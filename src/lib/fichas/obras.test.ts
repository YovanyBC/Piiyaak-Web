import { describe, expect, it } from "vitest"
import { citaObra, partirReferencia, validarObra } from "./obras"

describe("catálogo de obras", () => {
  it("separa obra, año y página de una referencia escrita a mano", () => {
    expect(partirReferencia("Diccionario Nasa Yuwe Castellano (2005), p. 45")).toEqual({
      obra: "Diccionario Nasa Yuwe Castellano",
      anio: 2005,
      detalle: "p. 45",
    })
    expect(partirReferencia("Cartilla Natalá (2022) pág. 12")).toEqual({ obra: "Cartilla Natalá", anio: 2022, detalle: "pág. 12" })
    expect(partirReferencia("Registro documental Llano Buco (2014)")).toEqual({ obra: "Registro documental Llano Buco", anio: 2014, detalle: null })
    expect(partirReferencia("Pthüuse'nxi ya'ja Pág 18.")).toEqual({ obra: "Pthüuse'nxi ya'ja", anio: null, detalle: "Pág 18" })
    expect(partirReferencia("Diccionario Nasa Yuwe - Castellano, 2025")).toEqual({ obra: "Diccionario Nasa Yuwe - Castellano", anio: 2025, detalle: null })
    expect(partirReferencia("https://www.ejemplo.org/nasa/palabra")).toMatchObject({ obra: "ejemplo.org", detalle: "https://www.ejemplo.org/nasa/palabra" })
  })
  it("cita con el año una sola vez", () => {
    expect(citaObra({ nombre: "Cartilla Natalá", anio: 2022 })).toBe("Cartilla Natalá (2022)")
    expect(citaObra({ nombre: "Cartilla Natalá (2022)", anio: 2022 })).toBe("Cartilla Natalá (2022)")
  })
  it("valida los datos de la obra", () => {
    expect(validarObra({ nombre: "ab" }).ok).toBe(false)
    expect(validarObra({ nombre: "Cartilla", url: "ejemplo.org" }).ok).toBe(false)
    expect(validarObra({ nombre: "Cartilla", anio: 2022 }).ok).toBe(true)
  })
})
