/**
 * Lo que hay DENTRO de cada ficha, para que el buscador lo encuentre: formas
 * y conjugaciones, palabras de los ejemplos y contexto cultural. Es un índice
 * en memoria que se arma con la base y se renueva cada minuto.
 */
import type { PrismaClient } from "@prisma/client"
import { conjugar } from "@/lib/gramatica/conjugaciones"
import { verbosConClase } from "@/lib/gramatica/datos"
import { describirRasgos, type Rasgos } from "@/lib/gramatica/rasgos"
import { claveBusqueda } from "@/lib/nasa-yuwe/normaliza"

export type TipoCoincidencia = "forma" | "conjugacion" | "ejemplo" | "contexto" | "escritura" | "traduccion"
export type Coincidencia = { tipo: TipoCoincidencia; texto: string; detalle: string | null }
export type EntradaIndice = Coincidencia & { fichaId: string; claves: string[] }
/** peso: 0.5 = es justo lo buscado; más alto = coincide menos. */
export type CoincidenciaConPeso = Coincidencia & { peso: number }

const DURACION_MS = 60_000
let guardado: { hasta: number; indice: EntradaIndice[] } | null = null

/** Palabras sueltas de una frase, como claves de búsqueda. */
const claves = (frase: string) => [...new Set(claveBusqueda(frase).split(/[^\p{L}\p{N}]+/u).filter(Boolean))]

/** La marca «(Propuesta PIIYAAK, …)» no es contenido: buscar «Piiyaak» no debe traerla. */
const sinSello = (t: string) =>
  t
    .replace(/\([^()]*PIIYAAK[^()]*\)/g, " ")
    .replace(/PIIYAAK/g, " ")
    .replace(/\s+/g, " ")
    .trim()

type PiezaFila = { texto: string; fichaId: string | null }
/** Fichas a las que lleva cada palabra de un ejemplo: la de la raíz con que empieza. */
export function entradasDeEjemplo(e: { lenta: string; rapida: string | null; es: string; piezas: PiezaFila[] }): EntradaIndice[] {
  const conFicha = e.piezas.filter((p): p is { texto: string; fichaId: string } => Boolean(p.fichaId)).map((p) => ({ fichaId: p.fichaId, clave: claveBusqueda(p.texto) }))
  const porFicha = new Map<string, Set<string>>()
  const poner = (id: string, k: string) => porFicha.set(id, (porFicha.get(id) ?? new Set()).add(k))
  for (const p of conFicha) if (p.clave) poner(p.fichaId, p.clave)
  for (const k of claves(`${e.rapida ?? ""} ${e.lenta}`)) {
    const mejor = conFicha.filter((p) => p.clave.length > 1 && k.startsWith(p.clave)).sort((a, b) => b.clave.length - a.clave.length)[0]
    if (mejor) poner(mejor.fichaId, k)
  }
  // El español solo cuenta si la frase es de una sola ficha: «Duermo» → Deh.
  const una = porFicha.size === 1 ? [...porFicha.keys()][0]! : null
  if (una) for (const k of claves(e.es)) if (k.length > 2) poner(una, k)
  const texto = e.rapida || e.lenta
  return [...porFicha].map(([fichaId, ks]) => ({ fichaId, tipo: "ejemplo" as const, texto, detalle: e.es, claves: [...ks] }))
}

export async function armarIndice(db: PrismaClient): Promise<EntradaIndice[]> {
  const visible = { in: ["VALIDADO", "SEGUN_FUENTE"] as ("VALIDADO" | "SEGUN_FUENTE")[] }
  const [formas, verbos, ejemplos, palabras] = await Promise.all([
    db.formaGramatical.findMany({
      where: { estado: visible, escritura: { eliminadoEn: null } },
      select: { forma: true, significado: true, rasgos: true, escritura: { select: { fichaId: true } } },
    }),
    verbosConClase(db),
    db.ejemplo.findMany({
      where: { estado: visible, eliminadoEn: null },
      select: { lenta: true, rapida: true, es: true, piezas: { select: { texto: true, fichaId: true } } },
    }),
    db.dictionaryWord.findMany({
      where: { status: "PUBLISHED", culturalContext: { not: null } },
      select: { id: true, culturalContext: true },
    }),
  ])
  const out: EntradaIndice[] = []
  const ya = new Set<string>()
  for (const f of formas) {
    const id = f.escritura.fichaId
    ya.add(`${id}|${claveBusqueda(f.forma)}`)
    out.push({
      fichaId: id,
      tipo: "forma",
      texto: f.forma,
      detalle: f.significado || describirRasgos(f.rasgos as Rasgos) || null,
      claves: [claveBusqueda(f.forma), ...claves(f.significado ?? "").filter((k) => k.length > 3)],
    })
  }
  for (const v of verbos)
    for (const g of conjugar(v))
      for (const c of g.formas) {
        const k = claveBusqueda(c.forma)
        if (ya.has(`${v.id}|${k}`)) continue
        out.push({ fichaId: v.id, tipo: "conjugacion", texto: c.forma, detalle: c.significado, claves: [k] })
      }
  for (const e of ejemplos) out.push(...entradasDeEjemplo(e))
  for (const w of palabras) {
    const t = sinSello(w.culturalContext ?? "")
    if (t) out.push({ fichaId: w.id, tipo: "contexto", texto: t, detalle: null, claves: [claveBusqueda(t)] })
  }
  return out
}

/** Pedazo del texto alrededor de lo buscado (sin cortar palabras). */
export function recorte(texto: string, clave: string, lado = 45): string {
  const palabras = texto.split(/\s+/)
  const i = Math.max(0, palabras.findIndex((p) => claveBusqueda(p).replace(/^[^\p{L}\p{N}]+/u, "").startsWith(clave.split(" ")[0]!)))
  let desde = i
  let hasta = i
  const largo = () => palabras.slice(desde, hasta + 1).join(" ").length
  while (desde > 0 && palabras.slice(desde, i).join(" ").length < lado) desde--
  while (hasta < palabras.length - 1 && largo() < lado * 2.4) hasta++
  return `${desde > 0 ? "…" : ""}${palabras.slice(desde, hasta + 1).join(" ")}${hasta < palabras.length - 1 ? "…" : ""}`
}

/** Peso de una entrada para lo buscado, o null si no coincide. */
function pesar(e: EntradaIndice, clave: string): number | null {
  if (e.tipo === "contexto") {
    if (clave.length < 3) return null
    // Solo al comienzo de una palabra: «sol» no trae «consolar».
    return new RegExp(`(^|[^\\p{L}\\p{N}])${clave.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "u").test(e.claves[0]!) ? 2.9 : null
  }
  const extra = e.tipo === "ejemplo" ? 0.1 : 0
  if (e.claves.includes(clave) || claveBusqueda(e.texto) === clave) return 0.5 + extra
  if (clave.length < 3) return null
  if (e.claves.some((k) => k.startsWith(clave))) return 2.5 + extra
  if (clave.includes(" ") && claveBusqueda(`${e.texto} ${e.detalle ?? ""}`).includes(clave)) return 2.5 + extra
  return clave.length > 3 && e.tipo !== "ejemplo" && e.claves[0]!.includes(clave) ? 2.7 : null
}

export function buscarEnIndice(indice: EntradaIndice[], query: string): Map<string, CoincidenciaConPeso[]> {
  const clave = claveBusqueda(query)
  const out = new Map<string, CoincidenciaConPeso[]>()
  if (clave.length < 2) return out
  for (const e of indice) {
    const peso = pesar(e, clave)
    if (peso === null) continue
    const texto = e.tipo === "contexto" ? recorte(e.texto, clave) : e.texto
    const lista = out.get(e.fichaId) ?? []
    // Una forma registrada y su ejemplo de una sola palabra dicen lo mismo.
    if (lista.some((x) => claveBusqueda(x.texto) === claveBusqueda(texto) && x.peso <= peso)) continue
    out.set(e.fichaId, [...lista, { tipo: e.tipo, texto, detalle: e.detalle, peso }])
  }
  for (const l of out.values()) l.sort((a, b) => a.peso - b.peso)
  return out
}

/** Nunca falla: sin las tablas, la búsqueda sigue como siempre. */
export async function buscarDentro(db: PrismaClient, query: string): Promise<Map<string, CoincidenciaConPeso[]>> {
  try {
    if (!guardado || guardado.hasta < Date.now()) guardado = { indice: await armarIndice(db), hasta: Date.now() + DURACION_MS }
    return buscarEnIndice(guardado.indice, query)
  } catch {
    return new Map()
  }
}
