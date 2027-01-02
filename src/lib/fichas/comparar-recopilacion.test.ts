import { describe, expect, it } from "vitest"
import { indiceParaComparar } from "./comparar-recopilacion"

const ver = indiceParaComparar([
  { id: "oreja", espanol: ["Oreja"], formas: [{ forma: "Thu'wẽ", territorioId: "wila" }] },
  { id: "conejo", espanol: ["Conejo, coneja"], formas: [{ forma: "Kãhpx", territorioId: "wila" }] },
  { id: "cero", espanol: ["Cero"], formas: [{ forma: "Taz", territorioId: "wila" }] },
  { id: "roble", espanol: ["Roble"], formas: [{ forma: "Pizx", territorioId: "wila" }] },
  { id: "dormir", espanol: ["Dormir"], formas: [{ forma: "Deh", territorioId: "wila" }] },
])
const r = (forma: string, espanol: string) => ver({ forma, espanol }).resultado

describe("comparar una recopilación con las fichas", () => {
  it("la misma palabra, aunque la nasal se marque con diéresis o el verbo lleve guion", () => {
    expect(r("Kähpx", "El conejo")).toBe("IGUAL")
    expect(r("Deh-, dehe-", "Dormir, acostarse")).toBe("IGUAL")
  })
  it("lo demás queda señalado para revisar", () => {
    expect(r("Thü'wë", "Oreja")).toBe("MARCA")
    expect(r("Mea", "Cero")).toBe("OTRA_FORMA")
    expect(r("Pizx", "Un millón")).toBe("OTRO_ESPANOL")
    expect(r("Tap", "Chilco")).toBe("NUEVA")
    expect(r("Selum", "Nombre por registrar.")).toBe("SIN_ESPANOL")
  })
})
