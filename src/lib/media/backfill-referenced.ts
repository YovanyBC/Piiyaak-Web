import type { PrismaClient } from "@prisma/client"
import { parseLessonContent, type LessonBlock } from "@/lib/courses/blocks"
import { collectMediaRefs, refsToKeys } from "@/lib/sync/full-bundle"
import { detectAudioMime } from "./audio"
import { detectImageType } from "./image"
import { sha256Hex } from "./hash"

export type ReferencedBackfillReport = {
  /** Claves referenciadas a las que se creó la fila con hash. */
  created: string[]
  /** Claves con fila existente a la que se completó el hash. */
  hashed: string[]
  /** Referencias cuyo objeto no está en R2 (o no es audio/imagen). */
  missing: string[]
}

/**
 * Garantiza que TODO medio que el robot del contenido offline referencia
 * (audio e ilustración de fichas, portadas de curso y bloques de lecciones)
 * tenga fila `MediaAsset` con `sha256`. Usa las mismas funciones que el
 * robot (`collectMediaRefs` / `refsToKeys`), así ambos coinciden.
 * Idempotente y no destructivo. Lee solo columnas necesarias (hay filas
 * legacy con fechas '0000-00-00').
 */
export async function backfillReferencedMedia(opts: {
  db: PrismaClient
  fetchBytes: (objectKey: string) => Promise<Buffer | null>
}): Promise<ReferencedBackfillReport> {
  const { db, fetchBytes } = opts
  const report: ReferencedBackfillReport = { created: [], hashed: [], missing: [] }

  const [words, courses, lessons] = await Promise.all([
    db.dictionaryWord.findMany({ select: { audioUrl: true, illustrationUrl: true } }),
    db.course.findMany({ select: { coverImage: true } }),
    db.lesson.findMany({ select: { content: true } }),
  ])
  const lessonBlocks: LessonBlock[][] = lessons.map((l) => {
    try {
      const parsed = parseLessonContent(l.content)
      return parsed.ok ? parsed.content.blocks : []
    } catch {
      return []
    }
  })
  const keys = refsToKeys(collectMediaRefs({ words, courses, lessonBlocks }))

  for (const key of keys) {
    const row = await db.mediaAsset.findFirst({
      where: { objectKey: key },
      select: { id: true, sha256: true },
    })
    if (row?.sha256) continue

    let bytes: Buffer | null = null
    try {
      bytes = await fetchBytes(key)
    } catch {
      bytes = null
    }
    if (!bytes) {
      report.missing.push(key)
      continue
    }
    const hash = sha256Hex(bytes)
    if (row) {
      await db.mediaAsset.updateMany({ where: { id: row.id }, data: { sha256: hash } })
      report.hashed.push(key)
      continue
    }
    const mimeType = detectAudioMime(bytes) ?? detectImageType(bytes)
    if (!mimeType) {
      report.missing.push(key)
      continue
    }
    await db.mediaAsset.create({
      data: {
        objectKey: key,
        filename: key.split("/").pop() ?? key,
        mimeType,
        size: bytes.length,
        sha256: hash,
      },
      select: { id: true },
    })
    report.created.push(key)
  }
  return report
}
