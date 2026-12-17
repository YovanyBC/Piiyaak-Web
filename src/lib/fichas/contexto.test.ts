import { describe, it, expect } from "vitest"
import { esContextoPorDefecto } from "./contexto"

describe("esContextoPorDefecto", () => {
  it("reconoce las etiquetas que venían por defecto", () => {
    for (const t of ["Palabra de la lengua Nasa Yuwe, dialecto Wila", "Anatomía", "Animal - Mamífero salvaje", "Tejido", 'aquello" - Pronombre'])
      expect(esContextoPorDefecto(t)).toBe(true)
  })
  it("conserva los textos escritos de verdad", () => {
    expect(esContextoPorDefecto("Relato del pueblo Nasa. Versión adaptada e interpretada por Yovany Baicue")).toBe(false)
    expect(esContextoPorDefecto("La ya'ja se teje en el fogón mientras se cuentan historias.")).toBe(false)
    expect(esContextoPorDefecto(null)).toBe(false)
  })
})
