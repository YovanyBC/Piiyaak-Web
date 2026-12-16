import { describe, it, expect, vi } from "vitest"
import { backfillLegacyImages, imageRefToKey } from "./backfill-images"

const BASE = "https://pub-x.r2.dev"
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])

function fakeDb(urls: (string | null)[], existingKeys: string[] = []) {
  return {
    dictionaryWord: { findMany: vi.fn().mockResolvedValue(urls.map((u) => ({ illustrationUrl: u }))) },
    mediaAsset: {
      findFirst: vi.fn().mockImplementation(async ({ where }: any) =>
        existingKeys.includes(where.objectKey) ? { id: "x" } : null
      ),
      create: vi.fn().mockResolvedValue({}),
    },
  } as any
}

describe("imageRefToKey", () => {
  it("extrae la clave images/ de una URL del bucket", () => {
    expect(imageRefToKey(`${BASE}/images/a.webp`, BASE)).toBe("images/a.webp")
    expect(imageRefToKey(`${BASE}/images/a.webp?v=2`, BASE + "/")).toBe("images/a.webp")
  })
  it("ignora URLs de otro origen o fuera de images/", () => {
    expect(imageRefToKey("https://otro.com/images/a.webp", BASE)).toBeNull()
    expect(imageRefToKey(`${BASE}/audios/a.ogg`, BASE)).toBeNull()
    expect(imageRefToKey(null, BASE)).toBeNull()
  })
})

describe("backfillLegacyImages", () => {
  it("crea la fila con hash para ilustraciones sin registro, una vez por clave", async () => {
    const db = fakeDb([`${BASE}/images/a.png`, `${BASE}/images/a.png`, `${BASE}/images/b.png`], ["images/b.png"])
    const fetchBytes = vi.fn().mockResolvedValue(PNG)
    const r = await backfillLegacyImages({ db, fetchBytes, publicBase: BASE })
    expect(r.created).toEqual(["images/a.png"])
    expect(db.mediaAsset.create).toHaveBeenCalledTimes(1)
    const data = db.mediaAsset.create.mock.calls[0][0].data
    expect(data.mimeType).toBe("image/png")
    expect(data.sha256).toMatch(/^[0-9a-f]{64}$/)
  })
  it("reporta como faltante si el objeto no está en R2", async () => {
    const db = fakeDb([`${BASE}/images/x.webp`])
    const r = await backfillLegacyImages({ db, fetchBytes: vi.fn().mockResolvedValue(null), publicBase: BASE })
    expect(r.missing).toEqual(["images/x.webp"])
    expect(db.mediaAsset.create).not.toHaveBeenCalled()
  })
})
