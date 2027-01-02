/**
 * «Mi territorio»: cuando la persona escoge un territorio, las listas
 * (búsqueda, palabra del día, sugeridas, destacadas) muestran la forma de
 * ese territorio si la palabra la tiene. Si no la tiene, queda la principal.
 * Nunca falla: sin tablas de fichas (o en pruebas) devuelve las palabras tal cual.
 */
import type { PrismaClient } from "@prisma/client"

export type ConTerritorio<T> = T & {
  nasaYuwePrincipal?: string
  formaDelTerritorio?: boolean
  /** Si la forma que se ve es de OTRO territorio (no hay en el escogido): su nombre corto. */
  territorioMostrado?: string
}

/** Lo que quiere decir una forma en su territorio (rasgos.significado), o null si es lo mismo que en la ficha. */
export function significadoDe(rasgos: unknown): string | null {
  const s = (rasgos as { significado?: unknown } | null)?.significado
  return typeof s === "string" && s.trim() ? s.trim() : null
}

/** Sin territorio escogido se muestra Kwẽe Zi'j. */
const POR_DEFECTO = "wila"

export function territorioDeLaUrl(url: string): string | null {
  try {
    const t = new URL(url).searchParams.get("territorio")
    return t && /^[a-z0-9-]{2,40}$/.test(t) ? t : null
  } catch {
    return null
  }
}

export async function aplicarTerritorio<T extends { id: string; nasaYuwe: string; audioUrl?: string | null }>(
  db: PrismaClient,
  palabras: T[],
  territorioId: string | null
): Promise<ConTerritorio<T>[]> {
  if (palabras.length === 0) return palabras
  if (!territorioId) return conSignificado(db, await marcarOtroTerritorio(db, palabras, POR_DEFECTO), POR_DEFECTO)
  try {
    const esc = await db.escritura.findMany({
      where: {
        fichaId: { in: palabras.map((p) => p.id) },
        territorioId,
        eliminadoEn: null,
        estado: { in: ["VALIDADO", "SEGUN_FUENTE"] },
      },
      orderBy: [{ estado: "desc" }, { creadoEn: "asc" }],
      select: { fichaId: true, forma: true },
    })
    const forma = new Map<string, string>()
    for (const e of esc) if (!forma.has(e.fichaId)) forma.set(e.fichaId, e.forma)
    // Audio de la forma del territorio (propio o de otra escritura con la
    // misma forma). Si no hay, la vista previa queda sin audio: mejor que
    // sonar otra forma (p. ej. «Txiwe» cuando se ve «Kiwe»).
    type ConAudio = { fichaId: string; forma: string; audios: { mediaAssetId: string }[] }
    const conAudio: ConAudio[] = forma.size
      ? await db.escritura.findMany({
          where: {
            fichaId: { in: [...forma.keys()] },
            eliminadoEn: null,
            estado: { not: "RETIRADO" },
            audios: { some: { eliminadoEn: null, estado: { in: ["VALIDADO", "SEGUN_FUENTE"] } } },
          },
          select: {
            fichaId: true,
            forma: true,
            audios: { where: { eliminadoEn: null, estado: { in: ["VALIDADO", "SEGUN_FUENTE"] } }, select: { mediaAssetId: true }, take: 1 },
          },
        })
      : []
    const assets: { id: string; objectKey: string }[] = conAudio.length
      ? await db.mediaAsset.findMany({
          where: { id: { in: conAudio.flatMap((e) => e.audios.map((x) => x.mediaAssetId)) } },
          select: { id: true, objectKey: true },
        })
      : []
    const base = (process.env.R2_PUBLIC_BASE_URL ?? "").replace(/\/$/, "")
    const keyDe = new Map(assets.map((x) => [x.id, x.objectKey] as const))
    const audioDe = (fichaId: string, f: string) => {
      const e = conAudio.find((x) => x.fichaId === fichaId && x.forma === f)
      const k = e?.audios[0] ? keyDe.get(e.audios[0].mediaAssetId) : undefined
      return k ? `${base}/${k}` : null
    }
    const conForma = palabras.map((p) => {
      const f = forma.get(p.id)
      if (!f || f === p.nasaYuwe) return p
      return {
        ...p,
        nasaYuwe: f,
        nasaYuwePrincipal: p.nasaYuwe,
        formaDelTerritorio: true,
        ...("audioUrl" in p ? { audioUrl: audioDe(p.id, f) } : {}),
      }
    })
    // Las que no tienen forma en el territorio escogido muestran la principal: se marca de qué territorio es.
    const sinForma = conForma.filter((p) => !forma.has(p.id))
    const marcadas = new Map((await marcarOtroTerritorio(db, sinForma, territorioId)).map((p) => [p.id, p]))
    return conSignificado(db, conForma.map((p) => marcadas.get(p.id) ?? p), territorioId)
  } catch {
    return palabras
  }
}

/** El español de ese territorio, si su forma quiere decir otra cosa (Sëhnxa: «bajar en diagonal» en Vxuu Beh). */
async function conSignificado<T extends { id: string }>(db: PrismaClient, palabras: T[], territorioId: string): Promise<T[]> {
  if (!palabras.some((p) => "spanish" in p)) return palabras
  try {
    const filas = await db.escritura.findMany({
      where: { fichaId: { in: palabras.map((p) => p.id) }, territorioId, eliminadoEn: null, estado: { in: ["VALIDADO", "SEGUN_FUENTE"] } },
      orderBy: [{ estado: "desc" }, { creadoEn: "asc" }],
      select: { fichaId: true, rasgos: true },
    })
    // Manda la primera forma del territorio, que es la que se muestra.
    const de = new Map<string, string | null>()
    for (const f of filas) if (!de.has(f.fichaId)) de.set(f.fichaId, significadoDe(f.rasgos))
    return palabras.map((p) => (de.get(p.id) ? { ...p, spanish: de.get(p.id)! } : p))
  } catch {
    return palabras
  }
}

/** Marca `territorioMostrado` en las palabras cuya forma principal no es del territorio indicado. */
async function marcarOtroTerritorio<T extends { id: string }>(db: PrismaClient, palabras: T[], territorioId: string): Promise<ConTerritorio<T>[]> {
  if (palabras.length === 0) return palabras
  try {
    const principales = await db.escritura.findMany({
      where: { fichaId: { in: palabras.map((p) => p.id) }, principal: true, eliminadoEn: null },
      select: { fichaId: true, territorioId: true, territorio: { select: { corto: true, nombreNasa: true } } },
    })
    const otro = new Map<string, string>()
    for (const e of principales) {
      if (e.territorioId && e.territorioId !== territorioId) otro.set(e.fichaId, e.territorio?.corto || e.territorio?.nombreNasa || e.territorioId)
    }
    return palabras.map((p) => (otro.has(p.id) ? { ...p, territorioMostrado: otro.get(p.id) } : p))
  } catch {
    return palabras
  }
}
