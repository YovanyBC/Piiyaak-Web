import type { PrismaClient } from "@prisma/client"
import { detectImageType } from "./image"
import { sha256Hex } from "./hash"

export type ImageBackfillReport = {
  /** Claves R2 de ilustraciones para las que se creó la fila con hash. */
  created: string[]
  /** Ilustraciones referenciadas cuyo objeto no está en R2 o no es imagen. */
  missing: string[]
}

/**
 * Convierte una URL pública de R2 en su clave (`images/…`). Devuelve null
 * si la URL no es de este bucket o no apunta a `images/`.
 */
export function imageRefToKey(ref: string | null | undefined, publicBase: string): string | null {
  if (!ref || !publicBase) return null
  const base = publicBase.replace(/\/$/, "")
  if (!ref.startsWith(`${base}/`)) return null
  const key = ref.slice(base.length + 1).split("?")[0]!
  if (!key.startsWith("images/") || key.includes("..")) return null
  return key
}

/**
 * Crea la fila `MediaAsset` (con sha256) de las ilustraciones legacy que
 * las fichas referencian pero que se subieron antes del registro de medios.
 * Idempotente: si la fila ya existe no hace nada. Nunca borra.
 */
export async function backfillLegacyImages(opts: {
  db: PrismaClient
  fetchBytes: (objectKey: string) => Promise<Buffer | null>
  publicBase: string
}): Promise<ImageBackfillReport> {
  const { db, fetchBytes, publicBase } = opts
  const report: ImageBackfillReport = { created: [], missing: [] }
  const words = await db.dictionaryWord.findMany({
    where: { illustrationUrl: { not: null } },
    select: { illustrationUrl: true },
  })
  const seen = new Set<string>()
  for (const w of words) {
    const key = imageRefToKey(w.illustrationUrl, publicBase)
    if (!key || seen.has(key)) continue
    seen.add(key)
    const existing = await db.mediaAsset.findFirst({
      where: { objectKey: key },
      select: { id: true },
    })
    if (existing) continue
    let bytes: Buffer | null = null
    try {
      bytes = await fetchBytes(key)
    } catch {
      bytes = null
    }
    const mimeType = bytes ? detectImageType(bytes) : null
    if (!bytes || !mimeType) {
      report.missing.push(key)
      continue
    }
    await db.mediaAsset.create({
      data: {
        objectKey: key,
        filename: key.split("/").pop() ?? key,
        mimeType,
        size: bytes.length,
        sha256: sha256Hex(bytes),
      },
    })
    report.created.push(key)
  }
  return report
}
