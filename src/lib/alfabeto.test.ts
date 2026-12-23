import { describe, expect, it } from "vitest"
import { CONSONANTES, VOCALES, sonidosDe, sugerirEjemplo } from "./alfabeto"

describe("alfabeto unificado", () => {
  it("tiene 32 vocales y la nasal larga con virgulilla solo en la primera", () => {
    expect(VOCALES).toHaveLength(32)
    expect(VOCALES).toContain("ãa")
    expect(VOCALES).not.toContain("ãã")
  })
  it("tiene las 37 consonantes del alfabeto (19 básicas y 18 palatalizadas)", () => {
    expect(CONSONANTES).toHaveLength(37)
    for (const c of ["pxh", "çxh", "vx", "nx", "lx", "çh"]) expect(CONSONANTES).toContain(c)
  })
  it("lee las consonantes compuestas antes que las simples", () => {
    expect(sonidosDe("Çxhab")).toEqual(["çxh", "a", "b"])
    expect(sonidosDe("Txiwe")).toEqual(["tx", "i", "w", "e"])
    expect(sonidosDe("Kh")).toEqual(["kh"])
  })
  it("reconoce larga, interrumpida, aspirada y nasales", () => {
    expect(sonidosDe("Luula")).toEqual(["l", "uu", "l", "a"])
    expect(sonidosDe("A'te")).toEqual(["a'", "t", "e"])
    expect(sonidosDe("Ah")).toEqual(["ah"])
    expect(sonidosDe("Kwẽe")).toEqual(["k", "w", "ẽe"])
    expect(sonidosDe("Ũ'")).toEqual(["ũ'"])
    expect(sonidosDe("Kiwë")).toEqual(["k", "i", "w", "ẽ"])
  })
  it("sugiere la palabra más corta con audio", () => {
    const p = [
      { id: "1", nasaYuwe: "Txiwe", spanish: "Tierra", audioUrl: "a" },
      { id: "2", nasaYuwe: "Tx", spanish: "x", audioUrl: null },
      { id: "3", nasaYuwe: "Yatx", spanish: "y", audioUrl: "b" },
    ]
    expect(sugerirEjemplo("tx", p)?.id).toBe("3")
    expect(sugerirEjemplo("p", p)).toBeNull()
  })
})
