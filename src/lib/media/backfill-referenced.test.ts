import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("@/lib/courses/blocks", () => ({
  parseLessonContent: (c: any) => ({ ok: true, content: { blocks: c.blocks ?? [] } }),
}))
vi.mock("@/lib/sync/full-bundle", () => ({
  collectMediaRefs: (input: any) => [
    ...input.words.map((w: any) => w.audioUrl).filter(Boolean),
    ...input.lessonBlocks.flat().map((b: any) => b.audioUrl).filter(Boolean),
  ],
  refsToKeys: (refs: string[]) => [...new Set(refs.map((r) => r.replace("https://cdn/", "")))],
}))

import { backfillReferencedMedia } from "./backfill-referenced"

const OGG = Buffer.from("OggS\0\x02aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "binary")

function fakeDb(rows: Record<string, { id: string; sha256: string | null }>) {
  return {
    dictionaryWord: { findMany: vi.fn().mockResolvedValue([{ audioUrl: "https://cdn/audios/a.ogg", illustrationUrl: null }]) },
    course: { findMany: vi.fn().mockResolvedValue([]) },
    lesson: { findMany: vi.fn().mockResolvedValue([{ content: { blocks: [{ audioUrl: "https://cdn/audios/leccion.ogg" }] } }]) },
    mediaAsset: {
      findFirst: vi.fn().mockImplementation(async ({ where }: any) => rows[where.objectKey] ?? null),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      create: vi.fn().mockResolvedValue({ id: "n" }),
    },
  } as any
}

describe("backfillReferencedMedia", () => {
  beforeEach(() => vi.clearAllMocks())

  it("crea la fila del audio usado en una lección y no toca los que ya tienen hash", async () => {
    const db = fakeDb({ "audios/a.ogg": { id: "1", sha256: "x" } })
    const r = await backfillReferencedMedia({ db, fetchBytes: vi.fn().mockResolvedValue(OGG) })
    expect(r.created).toEqual(["audios/leccion.ogg"])
    expect(db.mediaAsset.create).toHaveBeenCalledTimes(1)
    expect(db.mediaAsset.create.mock.calls[0][0].data.sha256).toMatch(/^[0-9a-f]{64}$/)
  })

  it("completa el hash de una fila existente sin hash", async () => {
    const db = fakeDb({ "audios/a.ogg": { id: "1", sha256: null }, "audios/leccion.ogg": { id: "2", sha256: "y" } })
    const r = await backfillReferencedMedia({ db, fetchBytes: vi.fn().mockResolvedValue(OGG) })
    expect(r.hashed).toEqual(["audios/a.ogg"])
    expect(db.mediaAsset.updateMany).toHaveBeenCalledTimes(1)
  })

  it("reporta faltantes si el objeto no está en R2", async () => {
    const db = fakeDb({})
    const r = await backfillReferencedMedia({ db, fetchBytes: vi.fn().mockResolvedValue(null) })
    expect(r.missing.sort()).toEqual(["audios/a.ogg", "audios/leccion.ogg"])
    expect(db.mediaAsset.create).not.toHaveBeenCalled()
  })
})
