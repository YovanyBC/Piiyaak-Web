import { describe, it, expect } from "vitest"
import { claveBusqueda, marcasAjenas, normalizaForma, separaMarcas, slugify } from "./normaliza"

describe("normalizaForma", () => {
  it("unifica las variantes del signo de glotal", () => {
    expect(normalizaForma("Yu’")).toBe("Yu'")
    expect(normalizaForma("Yu´")).toBe("Yu'")
    expect(normalizaForma("Yuʼ")).toBe("Yu'")
  })

  it("compone en NFC: ẽ escrita como e + tilde queda como una letra", () => {
    const descompuesta = "wẽ"
    expect(normalizaForma(descompuesta)).toBe("wẽ")
    expect(normalizaForma(descompuesta).length).toBe(2)
  })

  it("conserva tildes, cedillas y mayúsculas", () => {
    expect(normalizaForma("  Çxhab   Wala ")).toBe("Çxhab Wala")
    expect(normalizaForma("Kũ")).toBe("Kũ")
  })
})

describe("claveBusqueda", () => {
  it("iguala las formas que una persona escribiría distinto al buscar", () => {
    const clave = claveBusqueda("Yu'")
    expect(claveBusqueda("yu’")).toBe(clave)
    expect(claveBusqueda("YŨ'")).toBe(clave)
    expect(clave).toBe("yu")
  })

  it("quita cedilla y diéresis solo en la clave", () => {
    expect(claveBusqueda("Çbu")).toBe("cbu")
    expect(claveBusqueda("Ü")).toBe("u")
  })

  it("sirve para el español", () => {
    expect(claveBusqueda("Caña de Azúcar")).toBe("cana de azucar")
  })
})

describe("marcasAjenas", () => {
  it("no señala tilde, diéresis (las dos marcan nasal en el proyecto) ni cedilla", () => {
    expect(marcasAjenas("Çũ'x")).toEqual([])
    expect(marcasAjenas("Üsë")).toEqual([])
  })
  it("señala acentos agudos y otros diacríticos", () => {
    expect(marcasAjenas("pá")).toEqual(["\u0301"])
    expect(marcasAjenas("Å")).toEqual(["\u030A"])
  })
})

describe("separaMarcas", () => {
  it("convierte (Esp) en préstamo del español", () => {
    expect(separaMarcas("Namiku (Esp)")).toEqual({
      texto: "Namiku",
      marcas: [{ tipo: "prestamo", lengua: "español" }],
    })
  })
  it("convierte (Masculino)/(Femenino) en rasgo de género", () => {
    expect(separaMarcas("Yo (Femenino)")).toEqual({
      texto: "Yo",
      marcas: [{ tipo: "genero", valor: "femenino" }],
    })
  })
  it("deja el texto igual si no hay marcas", () => {
    expect(separaMarcas("Caña de azúcar")).toEqual({ texto: "Caña de azúcar", marcas: [] })
  })
})

describe("slugify", () => {
  it("genera slugs ASCII", () => {
    expect(slugify("Yu'")).toBe("yu")
    expect(slugify("Çxhab Wala")).toBe("cxhab-wala")
  })
})
