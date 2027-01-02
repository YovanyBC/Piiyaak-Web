/**
 * Recopilaciones ocultas: palabras de otros diccionarios y aplicaciones que el
 * equipo revisa antes de llevarlas a una ficha. Nada de aquí es público.
 */
import type { PrismaClient } from "@prisma/client"
import { normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import { indiceParaComparar, type Resultado } from "./comparar-recopilacion"

export const RECOPILACIONES = [
  { id: "kwesx-yuwe", nombre: "App Kwe'sx Yuwe (Llano Buco, 2020)", territorioId: "llanobuco" },
  { id: "tierradentro-2005", nombre: "Diccionario Nasa Yuwe – Castellano (Tierradentro, 2005)", territorioId: "tierradentro" },
] as const
export const DECISIONES = ["VARIANTE", "FICHA", "CORREGIR", "NO", "PREGUNTAR"] as const
export const MAX_FILAS = 500

const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) || null : null)
/** Solo enlaces a una página: nunca javascript: ni datos. */
const enlace = (v: unknown) => {
  const t = texto(v, 500)
  return t && /^https:\/\//i.test(t) ? t : null
}

export type FilaRecopilada = ReturnType<typeof leerFilas>[number]
export function leerFilas(x: unknown) {
  if (!Array.isArray(x)) return []
  return x.slice(0, MAX_FILAS).flatMap((v) => {
    const f = (v ?? {}) as Record<string, unknown>
    const forma = normalizaForma(texto(f.forma, 191) ?? "")
    const numero = Number(f.numero)
    if (!forma || !Number.isInteger(numero) || numero < 1) return []
    return [
      {
        numero,
        forma,
        espanol: texto(f.espanol, 500) ?? "",
        tema: texto(f.tema, 80),
        ejemplo: texto(f.ejemplo, 2000),
        referencia: texto(f.referencia, 191),
        audioUrl: enlace(f.audioUrl),
        fotoUrl: enlace(f.fotoUrl),
        dudosa: f.dudosa === true,
      },
    ]
  })
}

/** Guarda o corrige las filas; nunca toca la decisión ni la nota de quien ya revisó. */
export async function guardarFilas(db: PrismaClient, recopilacion: string, x: unknown) {
  const r = RECOPILACIONES.find((y) => y.id === recopilacion)
  if (!r) return null
  const filas = leerFilas(x)
  await db.$transaction(
    filas.map((f) =>
      db.entradaRecopilada.upsert({
        where: { recopilacion_numero: { recopilacion, numero: f.numero } },
        create: { ...f, recopilacion, territorioId: r.territorioId },
        update: f,
      })
    )
  )
  return filas.length
}

export async function listarRecopilacion(db: PrismaClient, recopilacion: string) {
  const VISIBLE = ["VALIDADO", "SEGUN_FUENTE"] as ("VALIDADO" | "SEGUN_FUENTE")[]
  const [entradas, fichas, terrs] = await Promise.all([
    db.entradaRecopilada.findMany({ where: { recopilacion }, orderBy: { numero: "asc" } }),
    db.ficha.findMany({
      where: { eliminadoEn: null, estado: { in: VISIBLE } },
      select: {
        id: true,
        glosas: { where: { eliminadoEn: null, estado: { in: VISIBLE } }, orderBy: { principal: "desc" }, select: { texto: true } },
        escrituras: { where: { eliminadoEn: null, estado: { in: VISIBLE } }, select: { forma: true, territorioId: true } },
      },
    }),
    db.territorio.findMany({ select: { id: true, corto: true } }),
  ])
  const comparar = indiceParaComparar(fichas.map((f) => ({ id: f.id, espanol: f.glosas.map((g) => g.texto), formas: f.escrituras })))
  const de = new Map(fichas.map((f) => [f.id, f]))
  const nombre = new Map(terrs.map((t) => [t.id, t.corto]))
  return entradas.map((e) => {
    const c: { resultado: Resultado; fichas: string[] } = comparar(e)
    return {
      id: e.id,
      numero: e.numero,
      tema: e.tema,
      forma: e.forma,
      espanol: e.espanol,
      ejemplo: e.ejemplo,
      referencia: e.referencia,
      audioUrl: e.audioUrl,
      fotoUrl: e.fotoUrl,
      dudosa: e.dudosa,
      decision: e.decision,
      nota: e.nota,
      resultado: c.resultado,
      fichas: c.fichas.map((id) => ({
        id,
        espanol: de.get(id)!.glosas[0]?.texto ?? "",
        formas: de.get(id)!.escrituras.map((x) => ({ forma: x.forma, territorio: nombre.get(x.territorioId ?? "") ?? "" })),
      })),
    }
  })
}
export type EntradaVista = Awaited<ReturnType<typeof listarRecopilacion>>[number]
