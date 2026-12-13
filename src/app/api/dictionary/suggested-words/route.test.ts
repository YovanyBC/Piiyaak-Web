import { vi, describe, it, expect, beforeEach } from "vitest"

vi.mock("@/lib/db", () => ({
  db: {
    dictionaryWord: { findMany: vi.fn() },
    viewHistory: { groupBy: vi.fn() },
    searchHistory: { groupBy: vi.fn() },
  },
}))

import { db } from "@/lib/db"
import { GET } from "./route"

function req(date?: string): Request {
  const url = date
    ? `http://localhost:3000/api/dictionary/suggested-words?date=${date}`
    : "http://localhost:3000/api/dictionary/suggested-words"
  return new Request(url)
}

interface Cand {
  id: string
  spanish: string
  nasaYuwe: string
  illustrationUrl: string | null
  audioUrl: string | null
}

let candidates: Cand[] = []
let views: Array<{ wordId: string; _count: { wordId: number } }> = []
let searches: Array<{ query: string; _count: { query: number } }> = []

const cand = (id: string, img = false, audio = false, spanish = `es-${id}`): Cand => ({
  id,
  spanish,
  nasaYuwe: `ny-${id}`,
  illustrationUrl: img ? `https://img/${id}` : null,
  audioUrl: audio ? `https://aud/${id}` : null,
})

function fullRow(id: string) {
  const c = candidates.find((x) => x.id === id)!
  return {
    ...c,
    pronunciation: null,
    culturalContext: null,
    category: null,
    examples: null,
  }
}

describe("GET /api/dictionary/suggested-words", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    candidates = []
    views = []
    searches = []
    vi.mocked(db.dictionaryWord.findMany).mockImplementation((async (args: any) => {
      if (args?.where?.id?.in) return args.where.id.in.map((id: string) => fullRow(id))
      return candidates
    }) as any)
    vi.mocked(db.viewHistory.groupBy).mockImplementation((async () => views) as any)
    vi.mocked(db.searchHistory.groupBy).mockImplementation((async () => searches) as any)
  })

  it("devuelve hasta 8 palabras y la fecha pedida", async () => {
    candidates = Array.from({ length: 12 }, (_, i) => cand(`w${i}`, true, true))
    const res = await GET(req("2026-05-24"))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.words).toHaveLength(8)
    expect(body.date).toBe("2026-05-24")
  })

  it("pone primero las más buscadas, entre las que tienen imagen o audio", async () => {
    candidates = [
      cand("a", true, false, "Agua"),
      cand("b", false, true, "Casa"),
      cand("c", true, true, "Sol"),
      cand("d", false, false, "Perro"),
    ]
    searches = [
      { query: "perro", _count: { query: 50 } }, // sin medios: no sube
      { query: "casa", _count: { query: 5 } },
      { query: "AGUA", _count: { query: 2 } },
    ]
    const body = await (await GET(req("2026-05-24"))).json()
    expect(body.words.map((w: any) => w.id)).toEqual(["b", "a", "c", "d"])
  })

  it("cuenta también las vistas de ficha", async () => {
    candidates = [cand("x", true, false), cand("y", true, false)]
    views = [{ wordId: "y", _count: { wordId: 3 } }]
    const body = await (await GET(req("2026-05-24"))).json()
    expect(body.words[0].id).toBe("y")
  })

  it("sin búsquedas, igual muestra palabras con medios (prefiere imagen + audio)", async () => {
    candidates = [cand("n", false, false), cand("i", true, false), cand("ia", true, true)]
    const body = await (await GET(req("2026-05-24"))).json()
    expect(body.words[0].id).toBe("ia")
    expect(body.words[body.words.length - 1].id).toBe("n")
  })

  it("es determinista para la misma fecha", async () => {
    candidates = Array.from({ length: 20 }, (_, i) => cand(`w${i}`, true, false))
    const b1 = await (await GET(req("2026-06-01"))).json()
    const b2 = await (await GET(req("2026-06-01"))).json()
    expect(b1.words.map((w: any) => w.id)).toEqual(b2.words.map((w: any) => w.id))
  })

  it("solo consulta palabras PUBLISHED", async () => {
    candidates = [cand("a", true, true)]
    await GET(req("2026-01-01"))
    expect(vi.mocked(db.dictionaryWord.findMany).mock.calls[0][0]).toEqual(
      expect.objectContaining({ where: { status: "PUBLISHED" } })
    )
  })

  it("convierte examples (JSON) en arreglo", async () => {
    candidates = [cand("a", true, true)]
    vi.mocked(db.dictionaryWord.findMany).mockImplementation((async (args: any) => {
      if (args?.where?.id?.in) {
        return [{ ...fullRow("a"), examples: JSON.stringify([{ spanish: "Mi casa", nasaYuwe: "ya:t" }]) }]
      }
      return candidates
    }) as any)
    const body = await (await GET(req("2026-03-15"))).json()
    expect(body.words[0].examples[0].spanish).toBe("Mi casa")
  })

  it("devuelve vacío si no hay palabras publicadas", async () => {
    const body = await (await GET(req("2026-01-01"))).json()
    expect(body.words).toEqual([])
  })

  it("400 con fecha inválida", async () => {
    const res = await GET(req("not-a-date"))
    expect(res.status).toBe(400)
  })

  it("500 si falla la base de datos", async () => {
    vi.mocked(db.dictionaryWord.findMany).mockRejectedValue(new Error("DB error"))
    const res = await GET(req())
    expect(res.status).toBe(500)
  })
})
