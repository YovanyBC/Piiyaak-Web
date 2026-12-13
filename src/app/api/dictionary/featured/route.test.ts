import { vi, describe, it, expect, beforeEach } from "vitest"

vi.mock("@/lib/db", () => ({
  db: {
    dictionaryWord: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    favorite: {
      groupBy: vi.fn(),
    },
  },
}))

import { db } from "@/lib/db"
import { GET } from "./route"

const word = (id: string, img = false, audio = false) => ({
  id,
  spanish: `es-${id}`,
  nasaYuwe: `ny-${id}`,
  pronunciation: null,
  category: "sustantivo",
  culturalContext: null,
  audioUrl: audio ? `https://aud/${id}` : null,
  illustrationUrl: img ? `https://img/${id}` : null,
})

function setup(
  words: ReturnType<typeof word>[],
  favs: Array<[string, number]>,
  total = words.length
) {
  vi.mocked(db.dictionaryWord.findMany).mockResolvedValue(words as never)
  vi.mocked(db.dictionaryWord.count).mockResolvedValue(total)
  vi.mocked(db.favorite.groupBy).mockResolvedValue(
    favs.map(([wordId, n]) => ({ wordId, _count: { wordId: n } })) as never
  )
}

describe("GET /api/dictionary/featured", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("ordena por cantidad de favoritos (manda sobre los medios)", async () => {
    setup([word("a", true, true), word("b"), word("c", true)], [["b", 5], ["c", 2]])
    const body = await (await GET()).json()
    expect(body.words.map((w: any) => w.id)).toEqual(["b", "c", "a"])
    expect(body.words[0].favoriteCount).toBe(5)
    expect(body.words[2].favoriteCount).toBe(0)
  })

  it("incluye ilustración y audio en cada palabra", async () => {
    setup([word("a", true, true)], [["a", 1]])
    const body = await (await GET()).json()
    expect(body.words[0].illustrationUrl).toBe("https://img/a")
    expect(body.words[0].audioUrl).toBe("https://aud/a")
  })

  it("sin favoritos, completa primero con palabras con imagen y/o audio", async () => {
    setup([word("n"), word("i", true), word("ia", true, true)], [])
    const body = await (await GET()).json()
    expect(body.words.map((w: any) => w.id)).toEqual(["ia", "i", "n"])
  })

  it("devuelve como máximo 12 palabras y el total publicado", async () => {
    setup(Array.from({ length: 30 }, (_, i) => word(`w${i}`)), [], 30)
    const body = await (await GET()).json()
    expect(body.words).toHaveLength(12)
    expect(body.totalWords).toBe(30)
  })

  it("solo consulta palabras PUBLISHED", async () => {
    setup([], [])
    await GET()
    expect(vi.mocked(db.dictionaryWord.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: "PUBLISHED" } })
    )
    expect(vi.mocked(db.dictionaryWord.count)).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: "PUBLISHED" } })
    )
  })

  it("200 con lista vacía si no hay palabras", async () => {
    setup([], [], 0)
    const res = await GET()
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.words).toEqual([])
    expect(body.totalWords).toBe(0)
  })

  it("500 si falla la base de datos", async () => {
    setup([], [])
    vi.mocked(db.dictionaryWord.findMany).mockRejectedValue(new Error("DB error"))
    const res = await GET()
    expect(res.status).toBe(500)
    const body = await res.json()
    expect(body.words).toEqual([])
  })
})
