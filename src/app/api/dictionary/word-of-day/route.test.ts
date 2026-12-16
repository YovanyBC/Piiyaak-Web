import { vi, describe, it, expect, beforeEach } from "vitest"

vi.mock("@/lib/db", () => ({
  db: {
    dictionaryWord: {
      count: vi.fn(),
      findMany: vi.fn(),
    },
  },
}))

import { db } from "@/lib/db"
import { hashDateKey } from "@/lib/word-ranking"
import { GET } from "./route"

function req(date?: string): Request {
  const url = date
    ? `http://localhost:3000/api/dictionary/word-of-day?date=${date}`
    : "http://localhost:3000/api/dictionary/word-of-day"
  return new Request(url)
}

const word = {
  id: "w1",
  spanish: "Agua",
  nasaYuwe: "Yu'",
  pronunciation: "yu'",
  audioUrl: "https://aud/w1.mp3",
  illustrationUrl: "https://img/w1.webp",
  culturalContext: null,
  category: "sustantivo",
  examples: JSON.stringify([{ spanish: "Agua fría", nasaYuwe: "Yu' fxiw" }]),
}

describe("GET /api/dictionary/word-of-day", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("devuelve la palabra con ilustración y audio, y la fecha pedida", async () => {
    vi.mocked(db.dictionaryWord.count).mockResolvedValue(10)
    vi.mocked(db.dictionaryWord.findMany).mockResolvedValue([word] as never)
    const res = await GET(req("2026-12-13"))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.date).toBe("2026-12-13")
    expect(body.word.illustrationUrl).toBe(word.illustrationUrl)
    expect(body.word.audioUrl).toBe(word.audioUrl)
    expect(body.word.examples[0].spanish).toBe("Agua fría")
  })

  it("prefiere palabras publicadas con ilustración", async () => {
    vi.mocked(db.dictionaryWord.count).mockResolvedValue(10)
    vi.mocked(db.dictionaryWord.findMany).mockResolvedValue([word] as never)
    await GET(req("2026-12-13"))
    const where = vi.mocked(db.dictionaryWord.findMany).mock.calls[0][0]?.where as any
    expect(where).toEqual({ status: "PUBLISHED", illustrationUrl: { not: null } })
  })

  it("sin ilustradas, elige entre las que tienen imagen o audio", async () => {
    vi.mocked(db.dictionaryWord.count)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(5)
    vi.mocked(db.dictionaryWord.findMany).mockResolvedValue([word] as never)
    await GET(req("2026-12-13"))
    const where = vi.mocked(db.dictionaryWord.findMany).mock.calls[0][0]?.where as any
    expect(where.OR).toEqual([
      { illustrationUrl: { not: null } },
      { audioUrl: { not: null } },
    ])
  })

  it("si no hay palabras con medios, usa todas las publicadas", async () => {
    vi.mocked(db.dictionaryWord.count)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(7)
    vi.mocked(db.dictionaryWord.findMany).mockResolvedValue([word] as never)
    await GET(req("2026-12-13"))
    const where = vi.mocked(db.dictionaryWord.findMany).mock.calls[0][0]?.where
    expect(where).toEqual({ status: "PUBLISHED" })
  })

  it("es determinista: skip = hash(fecha) % total", async () => {
    vi.mocked(db.dictionaryWord.count).mockResolvedValue(100)
    vi.mocked(db.dictionaryWord.findMany).mockResolvedValue([word] as never)
    await GET(req("2026-01-01"))
    const skip = vi.mocked(db.dictionaryWord.findMany).mock.calls[0][0]?.skip
    expect(skip).toBe(hashDateKey("2026-01-01") % 100)
  })

  it("word null si no hay palabras publicadas", async () => {
    vi.mocked(db.dictionaryWord.count).mockResolvedValue(0)
    const body = await (await GET(req("2026-01-01"))).json()
    expect(body.word).toBeNull()
  })

  it("400 con fecha inválida", async () => {
    const res = await GET(req("2026-02-30"))
    expect(res.status).toBe(400)
  })

  it("500 si falla la base de datos", async () => {
    vi.mocked(db.dictionaryWord.count).mockRejectedValue(new Error("DB"))
    const res = await GET(req())
    expect(res.status).toBe(500)
  })
})
