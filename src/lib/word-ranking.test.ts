import { describe, it, expect } from "vitest"
import {
  projectDateKey,
  isValidDateKey,
  hashDateKey,
  normalizeTerm,
  rankWords,
  addSearchScores,
} from "./word-ranking"

const w = (id: string, img = false, audio = false) => ({
  id,
  illustrationUrl: img ? `https://img/${id}` : null,
  audioUrl: audio ? `https://aud/${id}` : null,
})

describe("projectDateKey", () => {
  it("usa la fecha de Colombia, no la de UTC", () => {
    // 13 dic 2026 03:00 UTC = 12 dic 2026 22:00 en Bogotá
    expect(projectDateKey(new Date("2026-12-13T03:00:00Z"))).toBe("2026-12-12")
    // 13 dic 2026 06:00 UTC = 13 dic 2026 01:00 en Bogotá
    expect(projectDateKey(new Date("2026-12-13T06:00:00Z"))).toBe("2026-12-13")
  })
})

describe("isValidDateKey", () => {
  it("acepta YYYY-MM-DD válidas y rechaza el resto", () => {
    expect(isValidDateKey("2026-05-24")).toBe(true)
    expect(isValidDateKey("2026-02-30")).toBe(false)
    expect(isValidDateKey("not-a-date")).toBe(false)
    expect(isValidDateKey("2026-5-4")).toBe(false)
  })
})

describe("hashDateKey", () => {
  it("es determinista", () => {
    expect(hashDateKey("2026-05-24")).toBe(hashDateKey("2026-05-24"))
    expect(hashDateKey("2026-05-24")).not.toBe(hashDateKey("2026-05-25"))
  })
})

describe("normalizeTerm", () => {
  it("quita tildes, mayúsculas y espacios", () => {
    expect(normalizeTerm("  Águila ")).toBe("aguila")
  })
})

describe("rankWords", () => {
  const dateKey = "2026-12-13"

  it("mediaFirst: palabras con imagen/audio antes que una más buscada sin medios", () => {
    const words = [w("sin", false, false), w("img", true, false), w("aud", false, true)]
    const scores = new Map([["sin", 100], ["img", 1]])
    const out = rankWords(words, { scores, dateKey, limit: 3, mediaFirst: true })
    expect(out.map((x) => x.id)).toEqual(["img", "aud", "sin"])
  })

  it("mediaFirst: entre palabras con medios, manda la popularidad", () => {
    const words = [w("a", true, true), w("b", true, false), w("c", false, true)]
    const scores = new Map([["c", 5], ["b", 2]])
    const out = rankWords(words, { scores, dateKey, limit: 3, mediaFirst: true })
    expect(out.map((x) => x.id)).toEqual(["c", "b", "a"])
  })

  it("sin popularidad, prefiere imagen y audio juntos y luego rota estable", () => {
    const words = [w("x", true, false), w("y", true, true), w("z", false, true)]
    const out = rankWords(words, { scores: new Map(), dateKey, limit: 3, mediaFirst: true })
    expect(out[0].id).toBe("y")
    const again = rankWords(words, { scores: new Map(), dateKey, limit: 3, mediaFirst: true })
    expect(again.map((x) => x.id)).toEqual(out.map((x) => x.id))
  })

  it("mediaFirst false: manda la popularidad aunque no tenga medios", () => {
    const words = [w("sin", false, false), w("img", true, true)]
    const scores = new Map([["sin", 3], ["img", 1]])
    const out = rankWords(words, { scores, dateKey, limit: 2, mediaFirst: false })
    expect(out.map((x) => x.id)).toEqual(["sin", "img"])
  })

  it("respeta el límite", () => {
    const words = Array.from({ length: 20 }, (_, i) => w(`w${i}`, true, true))
    expect(rankWords(words, { scores: new Map(), dateKey, limit: 8, mediaFirst: true })).toHaveLength(8)
  })
})

describe("addSearchScores", () => {
  it("suma búsquedas que coinciden con español o Nasa Yuwe, sin tildes", () => {
    const words = [
      { id: "1", spanish: "Águila", nasaYuwe: "Uh" },
      { id: "2", spanish: "Agua", nasaYuwe: "Yu'" },
    ]
    const searches = [
      { query: "aguila", count: 3 },
      { query: "UH", count: 2 },
      { query: "yu'", count: 1 },
      { query: "agu", count: 9 }, // parcial: no cuenta
    ]
    const scores = addSearchScores(new Map([["2", 1]]), words, searches)
    expect(scores.get("1")).toBe(5)
    expect(scores.get("2")).toBe(2)
  })
})
