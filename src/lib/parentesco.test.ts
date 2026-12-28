import { describe, expect, it } from "vitest"
import { elegirPalabra } from "./parentesco"

describe("parentesco Kwẽe Zi'j", () => {
  it("hermanos según quién habla", () => {
    expect(elegirPalabra("hombre", "hermano", "mio").palabra).toBe("Yakthẽ'")
    expect(elegirPalabra("mujer", "hermana", "mio").palabra).toBe("Yakthẽ'")
    expect(elegirPalabra("mujer", "hermano", "suyo").palabra).toBe("Ziiy")
    expect(elegirPalabra("hombre", "hermana", "mio").palabra).toBe("Pe'sx")
  })
  it("la forma de «su» es la guardada, no una regla", () => {
    expect(elegirPalabra("hombre", "abuelo", "suyo").palabra).toBe("Neesx")
    expect(elegirPalabra("mujer", "tia-pe", "suyo").palabra).toBe("Penxũw")
  })
  it("si no hay dato, lo dice", () => {
    expect(elegirPalabra("hombre", "nieto", "suyo").palabra).toBeNull()
    expect(elegirPalabra("hombre", "tios-m", "mio").aviso).toMatch(/mamá/)
    expect(elegirPalabra("mujer", "esposo-hermana", "mio").palabra).toBeNull()
  })
})
