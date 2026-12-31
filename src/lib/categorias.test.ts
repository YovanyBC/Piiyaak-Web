import { describe, expect, it } from "vitest"
import { normalizarCategoria } from "./categorias"
import { validateRow } from "./import-helpers"
import { WORD_CATEGORIES } from "./admin-utils"

describe("normalizarCategoria", () => {
  it("guarda siempre el mismo identificador", () => {
    for (const v of ["Sustantivo", "SUSTANTIVO", " sustantivo "]) expect(normalizarCategoria(v)).toBe("sustantivo")
    expect(normalizarCategoria("Preposición")).toBe("preposicion")
    expect(normalizarCategoria("Onamatopeya")).toBe("onomatopeya")
  })
  it("acepta varias, sin repetir", () => {
    expect(normalizarCategoria("Sustantivo, VERBO, sustantivo")).toBe("sustantivo, verbo")
  })
  it("vacío es null y lo desconocido se conserva en minúscula", () => {
    expect(normalizarCategoria("  ")).toBeNull()
    expect(normalizarCategoria(null)).toBeNull()
    expect(normalizarCategoria("Locución")).toBe("locución")
  })
  it("el importador la aplica a cada fila", () => {
    const r = validateRow({ Palabra_esp: "Casa", Palabra_nyW: "Yat", Categoría: "Sustantivo" })
    expect(r.ok && r.data.category).toBe("sustantivo")
  })
  it("las opciones del panel ya vienen normalizadas", () => {
    for (const c of WORD_CATEGORIES) expect(normalizarCategoria(c.value)).toBe(c.value)
  })
})
