/**
 * «Mi territorio»: cuando la persona escoge un territorio, las listas
 * (búsqueda, palabra del día, sugeridas, destacadas) muestran la forma de
 * ese territorio si la palabra la tiene. Si no la tiene, queda la principal.
 * Nunca falla: sin tablas de fichas (o en pruebas) devuelve las palabras tal cual.
 */
import type { PrismaClient } from "@prisma/client"

export type ConTerritorio<T> = T & { nasaYuwePrincipal?: string; formaDelTerritorio?: boolean }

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
  if (!territorioId || palabras.length === 0) return palabras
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
    return palabras.map((p) => {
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
  } catch {
    return palabras
  }
}
