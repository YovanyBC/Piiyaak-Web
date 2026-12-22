import { describe, expect, it } from "vitest"
import { cambiarCaja } from "./mayusculas"

describe("cambiarCaja", () => {
  it("convierte respetando ç, tildes y saltillo", () => {
    expect(cambiarCaja("E'Ç", "minusculas")).toBe("e'ç")
    expect(cambiarCaja("e'ç", "mayusculas")).toBe("E'Ç")
    expect(cambiarCaja("E'Ç", "primera")).toBe("E'ç")
    expect(cambiarCaja("ĩKH", "primera")).toBe("Ĩkh")
    expect(cambiarCaja("'üus", "primera")).toBe("'Üus")
  })
})
