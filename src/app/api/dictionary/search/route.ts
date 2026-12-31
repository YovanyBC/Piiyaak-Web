import { NextRequest, NextResponse } from 'next/server'
import { aplicarTerritorio, territorioDeLaUrl } from "@/lib/fichas/territorio-formas"
import { db } from '@/lib/db'
import { claveBusqueda } from '@/lib/nasa-yuwe/normaliza'
import { buscarDentro, type CoincidenciaConPeso } from '@/lib/buscar/dentro'

/** Cuántas coincidencias de adentro de la ficha se envían (el desplegable). */
const MAX_COINCIDENCIAS = 8

/**
 * Otras escrituras y traducciones visibles que coinciden con la búsqueda.
 * Devuelve fichaId → textos que coincidieron. Nunca falla: sin tablas de
 * fichas (o en tests sin ellas) devuelve vacío y la búsqueda sigue igual.
 */
type Alterna = { tipo: 'escritura' | 'traduccion'; texto: string }
async function buscarAlternas(query: string): Promise<Map<string, Alterna[]>> {
  const out = new Map<string, Alterna[]>()
  const clave = claveBusqueda(query)
  if (clave.length < 2) return out
  try {
    const visible = { in: ["VALIDADO", "SEGUN_FUENTE"] as ("VALIDADO" | "SEGUN_FUENTE")[] }
    const [esc, glo] = await Promise.all([
      db.escritura.findMany({
        where: { formaBusqueda: { contains: clave }, estado: visible, eliminadoEn: null },
        select: { fichaId: true, forma: true },
        take: 30,
      }),
      db.glosa.findMany({
        where: { textoBusqueda: { contains: clave }, estado: visible, eliminadoEn: null },
        select: { fichaId: true, texto: true },
        take: 30,
      }),
    ])
    for (const e of esc) out.set(e.fichaId, [...(out.get(e.fichaId) ?? []), { tipo: 'escritura', texto: e.forma }])
    for (const g of glo) out.set(g.fichaId, [...(out.get(g.fichaId) ?? []), { tipo: 'traduccion', texto: g.texto }])
  } catch {
    // sin fichas: búsqueda clásica
  }
  return out
}

/**
 * Normalize a string for comparison:
 * - Lowercase
 * - Remove diacritics/accents (NFD decomposition + strip combining marks)
 * - Trim whitespace
 */
export function normalize(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip combining diacritical marks
    .toLowerCase()
    .trim()
}

/**
 * Relevance rank:
 *   0 = exact match (normalized field equals normalized query)
 *   1 = prefix match (field starts with query, after normalization)
 *   2 = partial/contains match (field contains query somewhere)
 *   3 = no match
 */
export function getRelevance(field: string, query: string): number {
  const nField = normalize(field)
  const nQuery = normalize(query)

  if (nField === nQuery) return 0 // exact match
  if (nField.startsWith(nQuery)) return 1 // prefix match
  if (nField.includes(nQuery)) return 2 // partial match
  return 3 // no match
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const query = searchParams.get('q')?.trim() ?? ''

  const MAX_QUERY_LENGTH = 100

  // Require at least 1 character to search
  if (query.length < 1) {
    return NextResponse.json(
      { results: [], total: 0, message: 'Query must be at least 1 character' },
      { status: 400 }
    )
  }

  if (query.length > MAX_QUERY_LENGTH) {
    return NextResponse.json(
      { results: [], total: 0, message: 'Query must be at most 100 characters' },
      { status: 400 }
    )
  }

  try {
    // La BD gratuita puede tardar segundos en frío (cold start) y el usuario
    // está en 2G/3G: mejor esperar hasta 8 s que devolver vacío a los 2 s.
    // El cliente muestra spinner mientras tanto (HU1.1.4).
    const timeoutMs = 8000

    const timeoutPromise = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), timeoutMs)
    )

    // Fetch more candidates than needed so we can rank and trim.
    // Vía ORM (findMany) en lugar de SQL crudo: la collation
    // utf8mb4_unicode_ci ya es case- y accent-insensitive, así que
    // `contains`/`startsWith` replican el LIKE anterior sin $queryRaw
    // (el raw fallaba en el MariaDB gestionado de Hostinger con 500,
    // mientras el mismo SQL andaba en phpMyAdmin y en local).
    const isSingleChar = query.length === 1

    const searchPromise = db.dictionaryWord.findMany({
      where: {
        status: "PUBLISHED",
        OR: isSingleChar
          ? [{ spanish: { startsWith: query } }, { nasaYuwe: { startsWith: query } }]
          : [{ spanish: { contains: query } }, { nasaYuwe: { contains: query } }],
      },
      select: {
        id: true,
        spanish: true,
        nasaYuwe: true,
        pronunciation: true,
        category: true,
        audioUrl: true,
      },
      take: 50,
    })

    // Fase 5: también encuentra la palabra por sus otras escrituras
    // (otros territorios) y otras traducciones al español.
    const altPromise = buscarAlternas(query)
    // Lo que hay dentro de las fichas: conjugaciones, ejemplos y contexto cultural.
    const dentroPromise = buscarDentro(db, query)

    const rawResults = await Promise.race([searchPromise, timeoutPromise])

    // If timeout occurred, return empty results
    if (rawResults === null) {
      return NextResponse.json({
        results: [],
        total: 0,
        message: 'Search timed out, please try again',
      })
    }

    const alternas = await Promise.race([altPromise, timeoutPromise.then(() => new Map<string, Alterna[]>())])
    const dentro = await Promise.race([dentroPromise, timeoutPromise.then(() => new Map<string, CoincidenciaConPeso[]>())])
    const yaEsta = new Set(rawResults.map((w) => w.id))
    const faltan = [...new Set([...alternas.keys(), ...dentro.keys()])].filter((id) => !yaEsta.has(id))
    const extra = faltan.length
      ? await db.dictionaryWord
          .findMany({
            where: { id: { in: faltan }, status: "PUBLISHED" },
            select: { id: true, spanish: true, nasaYuwe: true, pronunciation: true, category: true, audioUrl: true },
          })
          .catch(() => [])
      : []

    // Rank results by relevance: exact → prefix → partial
    const ranked = [...rawResults, ...extra]
      .map((word) => {
        // Best relevance across both fields (spanish and nasaYuwe) and the
        // other writings/translations of the same ficha.
        const relSpanish = getRelevance(word.spanish, query)
        const relNasa = getRelevance(word.nasaYuwe, query)
        const relAlt = Math.min(3, ...(alternas.get(word.id) ?? []).map((t) => getRelevance(t.texto, query)))
        const propia = Math.min(relSpanish, relNasa)
        const coincidencias = [
          ...(alternas.get(word.id) ?? [])
            .filter((t) => claveBusqueda(t.texto) !== claveBusqueda(word.nasaYuwe) && claveBusqueda(t.texto) !== claveBusqueda(word.spanish))
            .map((t) => ({ ...t, detalle: null, peso: Math.max(0.5, getRelevance(t.texto, query)) })),
          ...(dentro.get(word.id) ?? []),
        ]
          .sort((a, b) => a.peso - b.peso)
        const mejor = coincidencias[0]
        return {
          ...word,
          relevance: Math.min(propia, relAlt, mejor?.peso ?? 3),
          // La que se muestra sola: solo si explica por qué salió esta ficha.
          ...(mejor && mejor.peso < propia ? { exacta: mejor.peso < 1 } : {}),
          ...(coincidencias.length
            ? { coincidencias: coincidencias.slice(0, MAX_COINCIDENCIAS).map(({ peso: _peso, ...c }) => c) }
            : {}),
        }
      })
      .sort((a, b) => {
        // Primary sort: relevance (0=exact, 1=prefix, 2=partial)
        if (a.relevance !== b.relevance) return a.relevance - b.relevance
        // Secondary sort: alphabetical by spanish
        return a.spanish.localeCompare(b.spanish, 'es')
      })
      .slice(0, 10) // Return top 10 after ranking
      .map(({ relevance: _relevance, ...word }) => word)

    const conTerritorio = await aplicarTerritorio(db, ranked, territorioDeLaUrl(request.url))
    return NextResponse.json({
      results: conTerritorio,
      total: conTerritorio.length,
    })
  } catch (error) {
    console.error('Dictionary search error:', error)
    return NextResponse.json(
      { results: [], total: 0, message: 'Internal server error' },
      { status: 500 }
    )
  }
}
