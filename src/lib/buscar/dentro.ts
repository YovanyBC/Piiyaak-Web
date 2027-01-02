/**
 * Lo que hay DENTRO de cada ficha, para que el buscador lo encuentre: formas
 * y conjugaciones, palabras de los ejemplos y contexto cultural. Es un índice
 * en memoria que se arma con la base y se renueva cada minuto.
 */
import type { PrismaClient } from "@prisma/client"
import { conjugar } from "@/lib/gramatica/conjugaciones"
import { perfilDe } from "@/lib/gramatica/verbos-datos"
import { nombresConSufijos, verbosConClase } from "@/lib/gramatica/datos"
import { describirRasgos, type Rasgos } from "@/lib/gramatica/rasgos"
import { significadoDe } from "@/lib/fichas/territorio-formas"
import { claveBusqueda } from "@/lib/nasa-yuwe/normaliza"
import { buscarEnIndice, type CoincidenciaConPeso, type EntradaIndice } from "./en-indice"

export type { Coincidencia, CoincidenciaConPeso, EntradaIndice, TipoCoincidencia } from "./en-indice"

const DURACION_MS = 60_000
let guardado: { hasta: number; indice: EntradaIndice[] } | null = null

/** Palabras sueltas de una frase, como claves de búsqueda. */
const claves = (frase: string) => [...new Set(claveBusqueda(frase).split(/[^\p{L}\p{N}]+/u).filter(Boolean))]

/** «aprendamos, vamos a aprender» → las dos, enteras («quiero dormir» no sale al buscar «quiero»). */
const enEspanol = (t: string) => t.replace(/\(.*?\)/g, "").split(",").map(claveBusqueda).filter((k) => k.length > 2)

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
  const [formas, verbos, nombres, significados, ejemplos, palabras] = await Promise.all([
    db.formaGramatical.findMany({
      where: { estado: visible, escritura: { eliminadoEn: null } },
      select: { forma: true, significado: true, rasgos: true, escritura: { select: { fichaId: true } } },
    }),
    verbosConClase(db),
    nombresConSufijos(db).catch(() => []),
    // Lo que una forma quiere decir solo en su territorio.
    db.escritura
      .findMany({ where: { eliminadoEn: null, estado: visible, ficha: { eliminadoEn: null } }, select: { fichaId: true, forma: true, rasgos: true } })
      .catch(() => []),
    db.ejemplo.findMany({
      where: { estado: visible, eliminadoEn: null },
      select: { lenta: true, rapida: true, es: true, piezas: { select: { texto: true, fichaId: true } } },
    }),
    db.dictionaryWord.findMany({
      where: { status: "PUBLISHED", culturalContext: { not: null } },
      select: { id: true, culturalContext: true },
    }),
  ])
  const perfil = (await perfilDe(db, "wila"))?.perfil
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
    for (const g of conjugar(v, perfil))
      for (const c of g.formas)
        for (const [i, forma] of [c.forma, ...(c.tambien ?? [])].entries()) {
          const k = claveBusqueda(forma)
          // Una forma se dice una vez por ficha: la primera en el orden de los tiempos.
          if (ya.has(`${v.id}|${k}`)) continue
          ya.add(`${v.id}|${k}`)
          out.push({ fichaId: v.id, tipo: "conjugacion", texto: forma, detalle: c.significado, claves: [k, ...(c.traducida && i === 0 ? enEspanol(c.significado) : [])] })
        }
  for (const n of nombres)
    for (const c of n.formas) {
      const k = claveBusqueda(c.forma)
      if (!ya.has(`${n.id}|${k}`)) out.push({ fichaId: n.id, tipo: "forma", texto: c.forma, detalle: c.significado, claves: [k, claveBusqueda(c.significado)] })
    }
  for (const s of significados) {
    const es = significadoDe(s.rasgos)
    if (es) out.push({ fichaId: s.fichaId, tipo: "forma", texto: s.forma, detalle: es, claves: [claveBusqueda(s.forma), ...claves(es).filter((k) => k.length > 3)] })
  }
  for (const e of ejemplos) out.push(...entradasDeEjemplo(e))
  for (const w of palabras) {
    const t = sinSello(w.culturalContext ?? "")
    if (t) out.push({ fichaId: w.id, tipo: "contexto", texto: t, detalle: null, claves: [claveBusqueda(t)] })
  }
  return out
}

/** El índice, armado a lo sumo una vez por minuto. */
export async function indiceGuardado(db: PrismaClient): Promise<EntradaIndice[]> {
  if (!guardado || guardado.hasta < Date.now()) guardado = { indice: await armarIndice(db), hasta: Date.now() + DURACION_MS }
  return guardado.indice
}

/** Nunca falla: sin las tablas, la búsqueda sigue como siempre. */
export async function buscarDentro(db: PrismaClient, query: string): Promise<Map<string, CoincidenciaConPeso[]>> {
  try {
    return buscarEnIndice(await indiceGuardado(db), query)
  } catch {
    return new Map()
  }
}
