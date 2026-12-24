import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/sonidos-db", () => ({
  sonidosConEjemplos: vi.fn(async () => [
    { id: "a", audioUrl: "https://x/a.ogg", ejemplo: { id: "w1", nasaYuwe: "Al", spanish: "Sol", audioUrl: null }, ejemploElegido: false },
    { id: "p", audioUrl: null, ejemplo: null, ejemploElegido: false },
  ]),
}))

import { GET } from "./route"
import { GET as getRelatos } from "../relatos/route"

describe("GET /api/sonidos", () => {
  it("devuelve vocales, grupos de consonantes y sonidos", async () => {
    const res = await GET()
    const j = await res.json()
    expect(j.vocales[0]).toEqual({ id: "breve", titulo: "Breve", formas: ["i", "e", "a", "u"] })
    expect(j.vocales.find((v: { id: string }) => v.id === "nasal-larga").formas).toContain("ãa")
    expect(j.consonantes.length).toBeGreaterThan(5)
    expect(j.sonidos[0]).toEqual({ id: "a", audioUrl: "https://x/a.ogg", ejemplo: { id: "w1", nasaYuwe: "Al", spanish: "Sol", audioUrl: null } })
    expect(j.sonidos[1].ejemplo).toBeNull()
  })
})

describe("GET /api/relatos", () => {
  it("devuelve la lista de relatos", async () => {
    const j = await getRelatos().json()
    expect(j.relatos[0].id).toBe("tupa-mama")
    expect(j.relatos[0].parrafos.length).toBeGreaterThan(0)
  })
})
