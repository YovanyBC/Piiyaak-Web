/**
 * Lo que el público ve de una ficha (fase 5): sello de validación, otras
 * traducciones, cómo se escribe en cada territorio y temas. Se lee de las
 * tablas de fichas; si la palabra aún no tiene ficha devuelve null y la
 * página se muestra como antes.
 */
import type { PrismaClient } from "@prisma/client"
import { sinMarca } from "./fuentes"
import { significadoDe } from "./territorio-formas"

const VISIBLE = ["VALIDADO", "SEGUN_FUENTE"] as const
const visible = (e: string) => (VISIBLE as readonly string[]).includes(e)

export type Sello = {
  tipo: "VALIDADO" | "SEGUN_FUENTE"
  texto: string
  fuente: string | null
  /** Código de la fuente (S01…): enlaza a /fuentes#S01. */
  codigo?: string | null
  /** Explicación de la fuente (de dónde viene y quién la recopiló). */
  detalle?: string | null
}

export type FichaPublica = {
  codigo: string
  sello: Sello
  categoria: string | null
  glosas: string[] // otras traducciones al español (sin la principal)
  escrituras: {
    id: string
    forma: string
    /** Lo que quiere decir en ese territorio, si no es lo mismo que en la ficha. */
    significado?: string | null
    territorio: string | null // nombre visible: «Kwẽe Zi'j (Resguardo Indígena de Huila)»
    territorioId: string | null
    territorioCorto: string | null // «Kwẽe Zi'j»: para listas cortas
    referencia: string | null // libro, cartilla (con página) o enlace de donde se tomó
    audios: { url: string; nota: string | null }[] // grabaciones de ESTA forma
    alfabeto: string
    principal: boolean
    sello: Sello
  }[]
  temas: string[]
  prestamoLengua: string | null
  /** Otras fichas publicadas que se escriben igual (homónimos: Uy = ver / encontrar). */
  mismaEscritura?: { id: string; spanish: string; audioUrl: string | null }[]
}

type FuenteFila = { codigo: string; corto: string; nombre: string; permisos: string | null } | null | undefined

/** Obra del catálogo + detalle (página): «Diccionario… (2005), p. 45». */
function referenciaCompleta(
  f: { tipo: string | null; nombre: string; anio: number | null; url: string | null } | null,
  detalle: string | null
): string | null {
  if (!f || f.tipo !== "obra") return detalle
  if (detalle && /^https?:\/\//.test(detalle)) return detalle
  const cita = f.anio && !f.nombre.includes(`(${f.anio})`) ? `${f.nombre} (${f.anio})` : f.nombre
  return detalle ? `${cita}, ${detalle}` : cita
}

/** Agrega «Aportó: …» a la explicación del sello. */
function conAportante(s: Sello, aportante: string | null): Sello {
  if (!aportante) return s
  return { ...s, detalle: [s.detalle, `Aportó: ${aportante}.`].filter(Boolean).join(" ") }
}

function sello(estado: string, fuente: FuenteFila, origen?: string | null, territorioId?: string | null): Sello {
  // Forma registrada por el equipo en otro territorio sin fuente propia: es
  // recopilación (no conocimiento propio de Kwẽe Zi'j).
  if (estado !== "VALIDADO" && !fuente && origen === "PROPIO")
    return territorioId && territorioId !== "wila"
      ? { tipo: "SEGUN_FUENTE", texto: "Recopilación PIIYAAK", fuente: null, codigo: null, detalle: "Forma recopilada por el equipo PIIYAAK para este territorio. Falta validarla con la comunidad." }
      : { tipo: "SEGUN_FUENTE", texto: "Recopilación PIIYAAK", fuente: null, codigo: null, detalle: "Forma registrada por el equipo PIIYAAK para este territorio. Falta validarla con la comunidad." }
  return estado === "VALIDADO"
    ? { tipo: "VALIDADO", texto: "Validado por la comunidad", fuente: null, detalle: null }
    : {
        tipo: "SEGUN_FUENTE",
        texto: fuente ? sinMarca(fuente.corto) : "Según la fuente",
        fuente: fuente ? sinMarca(fuente.corto) : null,
        codigo: fuente?.codigo ?? null,
        detalle: fuente ? [fuente.nombre, fuente.permisos].filter(Boolean).join(". ") : null,
      }
}

export async function fichaPublica(db: PrismaClient, id: string): Promise<FichaPublica | null> {
  const f = await db.ficha.findUnique({
    where: { id },
    include: {
      categoria: { select: { nombre: true } },
      glosas: { where: { eliminadoEn: null } },
      escrituras: {
        where: { eliminadoEn: null },
        include: {
          territorio: { select: { nombre: true, corto: true, publico: true } },
          fuente: { select: { codigo: true, corto: true, nombre: true, permisos: true, tipo: true, anio: true, url: true } },
          audios: { where: { eliminadoEn: null, estado: { in: ["VALIDADO", "SEGUN_FUENTE"] } }, orderBy: { creadoEn: "asc" } },
        },
      },
      temas: { include: { tema: { include: { padre: { select: { nombre: true } } } } } },
    },
  })
  if (!f || !visible(f.estado) || f.eliminadoEn) return null
  // URL pública de cada audio por escritura (MediaAsset en R2).
  const assetIds = f.escrituras.flatMap((e) => e.audios.map((a) => a.mediaAssetId))
  const assets = assetIds.length
    ? await db.mediaAsset.findMany({ where: { id: { in: assetIds } }, select: { id: true, objectKey: true } })
    : []
  const base = (process.env.R2_PUBLIC_BASE_URL ?? "").replace(/\/$/, "")
  const urlDe = new Map(assets.map((a) => [a.id, `${base}/${a.objectKey}`]))
  // Las formas de territorios ocultos del sitio no se muestran (la principal siempre).
  const escrituras = f.escrituras
    .filter((e) => visible(e.estado))
    .filter((e) => e.principal || !e.territorio || e.territorio.publico !== false)
    .sort((a, b) => Number(b.principal) - Number(a.principal))
  const fuentePrincipal = escrituras[0]?.fuente ?? null
  return {
    codigo: f.codigo,
    // El sello sigue a la escritura principal: es lo que la comunidad valida.
    sello: sello(escrituras[0]?.estado ?? f.estado, fuentePrincipal),
    categoria: f.categoria?.nombre ?? null,
    glosas: f.glosas.filter((g) => visible(g.estado) && !g.principal).map((g) => g.texto),
    escrituras: escrituras.map((e) => ({
      id: e.id,
      forma: e.forma,
      significado: significadoDe(e.rasgos),
      territorio: e.territorio?.nombre ?? null,
      territorioId: e.territorioId,
      territorioCorto: e.territorio?.corto ?? null,
      referencia: referenciaCompleta(e.fuente, (e.rasgos as { referencia?: string } | null)?.referencia ?? null),
      // Si esta forma no tiene grabación propia pero otra escritura con la
      // MISMA forma sí la tiene, se comparte (no hay que grabarla otra vez).
      audios: (e.audios.length ? e.audios : (escrituras.find((x) => x.forma === e.forma && x.audios.length)?.audios ?? []))
        .map((a) => ({ url: urlDe.get(a.mediaAssetId) ?? "", nota: a.nota }))
        .filter((a) => a.url),
      alfabeto: e.alfabeto,
      principal: e.principal,
      sello: conAportante(sello(e.estado, e.fuente, e.origen, e.territorioId), (e.rasgos as { aportante?: string } | null)?.aportante ?? null),
    })),
    temas: f.temas
      .map((t) => (t.tema.padre ? `${t.tema.padre.nombre} › ${t.tema.nombre}` : t.tema.nombre))
      .sort((a, b) => a.localeCompare(b, "es")),
    prestamoLengua: f.prestamoLengua,
    mismaEscritura: await mismaEscritura(db, id).catch(() => []),
  }
}

export type GrupoEscritura = {
  forma: string
  referencias: string[]
  territorios: { id: string | null; nombre: string; corto: string }[]
  sello: Sello
  /** Primer audio disponible de esa forma (para «En otros territorios»). */
  audioUrl?: string | null
}

/**
 * Agrupa las escrituras iguales: si varios territorios escriben la palabra
 * igual, sale una sola línea con todos ellos (no una por territorio).
 * Devuelve el grupo de la forma principal y los demás.
 */
export function agruparEscrituras(
  escrituras: FichaPublica["escrituras"],
  /** «Mi territorio»: si la ficha tiene su forma, esa pasa a ser la principal. */
  preferido?: string | null
): { principal: GrupoEscritura | null; otras: GrupoEscritura[] } {
  const grupos = new Map<string, GrupoEscritura & { principal: boolean; todasValidadas: boolean }>()
  for (const e of escrituras) {
    const g = grupos.get(e.forma) ?? { forma: e.forma, referencias: [], territorios: [], sello: e.sello, principal: false, todasValidadas: true }
    if (e.referencia && !g.referencias.includes(e.referencia)) g.referencias.push(e.referencia)
    if (!g.audioUrl && e.audios?.[0]?.url) g.audioUrl = e.audios[0].url
    if (e.territorio) g.territorios.push({ id: e.territorioId, nombre: e.territorio, corto: e.territorioCorto ?? e.territorio })
    g.principal ||= e.principal
    g.todasValidadas &&= e.sello.tipo === "VALIDADO"
    // El sello del grupo: validado solo si todas lo están; si no, la primera fuente.
    if (e.sello.tipo !== "VALIDADO" && g.sello.tipo === "VALIDADO") g.sello = e.sello
    grupos.set(e.forma, g)
  }
  const lista = [...grupos.values()]
  const limpiar = ({ forma, referencias, territorios, sello, audioUrl }: GrupoEscritura) => ({ forma, referencias, territorios, sello, audioUrl: audioUrl ?? null })
  const pref = preferido ? lista.find((g) => g.territorios.some((t) => t.id === preferido)) : undefined
  const p = pref ?? lista.find((g) => g.principal)
  return { principal: p ? limpiar(p) : null, otras: lista.filter((g) => g !== p).map(limpiar) }
}

const claveForma = (s: string) => s.normalize("NFC").replace(/[’ʼ´`‘]/g, "'").trim().toLocaleLowerCase("es")

/** Fichas publicadas con la misma forma principal (sin contar mayúsculas ni la variante del apóstrofo). */
async function mismaEscritura(db: PrismaClient, id: string) {
  const w = await db.dictionaryWord.findUnique({ where: { id }, select: { nasaYuwe: true } })
  if (!w?.nasaYuwe) return []
  const k = claveForma(w.nasaYuwe)
  const otros = await db.dictionaryWord.findMany({
    where: { status: "PUBLISHED", id: { not: id }, nasaYuwe: { startsWith: w.nasaYuwe.slice(0, 1) } },
    select: { id: true, spanish: true, nasaYuwe: true, audioUrl: true },
  })
  return otros.filter((o) => claveForma(o.nasaYuwe) === k).map(({ id, spanish, audioUrl }) => ({ id, spanish, audioUrl }))
}
