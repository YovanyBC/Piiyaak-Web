/**
 * Une el ejemplo con el analizador de piezas (segmentar.ts): carga raíces y
 * morfemas de la base, parte cada palabra y la enlaza a fichas y sufijos.
 */
import type { PrismaClient } from "@prisma/client"
import { analizarFrase, esSeparada, habladaDesde, separadaDesde, type Diccionario, type Segmento } from "./segmentar"

let cache: { dic: Diccionario; hasta: number } | null = null

/** Raíces (formas vigentes de las fichas) y morfemas. Se guarda 5 minutos. */
export async function cargarDiccionario(db: PrismaClient, fresco = false): Promise<Diccionario> {
  if (!fresco && cache && cache.hasta > Date.now()) return cache.dic
  const [esc, morf] = await Promise.all([
    db.escritura.findMany({
      where: { eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] }, ficha: { eliminadoEn: null } },
      select: { forma: true, fichaId: true, territorioId: true, ficha: { select: { claseRaiz: true } } },
    }),
    db.morfema.findMany({
      where: { eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] } },
      select: { id: true, forma: true, formaCorta: true, grupo: true, significado: true, territorioId: true, tipo: true, fichaId: true },
    }),
  ])
  const dic: Diccionario = {
    // Las formas con espacios («Wẽe ũs») no sirven como raíz de una sola palabra.
    raices: esc.filter((e) => e.forma && !/\s/.test(e.forma.trim())).map((e) => ({ forma: e.forma, fichaId: e.fichaId, territorioId: e.territorioId, clase: e.ficha?.claseRaiz ?? null })),
    morfemas: morf,
  }
  cache = { dic, hasta: Date.now() + 5 * 60_000 }
  return dic
}

export type PiezaAnalizada = {
  texto: string
  fichaId: string | null
  escrituraId: string | null
  segmentos: Segmento[] | null
  morfemas: string | null
}

/**
 * Completa las piezas ya enlazadas por palabra entera: guarda sus segmentos y,
 * si la palabra no tenía ficha, enlaza la de su raíz.
 */
export function completarPiezas(
  piezas: { texto: string; fichaId: string | null; escrituraId: string | null }[],
  dic: Diccionario,
  territorioId: string | null
): PiezaAnalizada[] {
  const analisis = analizarFrase(piezas.map((p) => p.texto).join(" "), dic, territorioId)
  return piezas.map((p, i) => {
    const segs = analisis[i]?.texto === p.texto ? analisis[i]!.segmentos : null
    const raiz = segs?.find((s) => s.tipo === "raiz" && s.fichaId)
    const ids = [...new Set((segs ?? []).filter((s) => s.morfemaId).map((s) => s.morfemaId!))]
    const util = segs && (segs.length > 1 || segs[0]?.tipo === "morfema")
    return {
      texto: p.texto,
      fichaId: p.fichaId ?? raiz?.fichaId ?? null,
      escrituraId: p.fichaId ? p.escrituraId : null,
      segmentos: util ? segs : null,
      morfemas: ids.length ? ids.join(" ").slice(0, 500) : null,
    }
  })
}

/**
 * Si llega solo una versión, propone la otra: la separada (palabra por palabra)
 * se guarda en `lenta` y la hablada en `rapida`.
 */
export function proponerVersiones(lenta: string, rapida: string | null, dic: Diccionario, territorioId: string | null) {
  if (rapida) return { lenta, rapida, propuesta: false }
  // Una sola palabra no necesita versión «palabra por palabra»: sus piezas se ven al tocarla.
  if (!/\s/.test(lenta.trim())) return { lenta, rapida: null, propuesta: false }
  const a = analizarFrase(lenta, dic, territorioId)
  const tieneSufijos = a.some((p) => p.segmentos.some((s) => s.tipo === "morfema"))
  if (!tieneSufijos) return { lenta, rapida: null, propuesta: false }
  if (esSeparada(lenta, dic)) {
    const h = habladaDesde(a, dic)
    return { lenta, rapida: h !== lenta ? h : null, propuesta: h !== lenta }
  }
  const s = separadaDesde(a, dic)
  return s !== lenta ? { lenta: s, rapida: lenta, propuesta: true } : { lenta, rapida: null, propuesta: false }
}
