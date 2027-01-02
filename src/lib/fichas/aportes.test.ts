import { describe, expect, it } from "vitest"
import { aporteVacio, estadoDeFicha, leerAporte } from "./aportes"

const bien = leerAporte({ dibujo: "BIEN", nasa: "BIEN", espanol: "BIEN" })

describe("aportes de un encuentro", () => {
  it("se acepta cuando se revisó completa y nadie pidió cambios", () => {
    expect(estadoDeFicha([], true)).toBe("SIN_REVISAR")
    expect(estadoDeFicha([bien], true)).toBe("ACEPTADA")
    expect(estadoDeFicha([leerAporte({ nasa: "BIEN", espanol: "BIEN" })], true)).toBe("SIN_REVISAR")
    expect(estadoDeFicha([leerAporte({ nasa: "BIEN", espanol: "BIEN" })], false)).toBe("ACEPTADA")
  })
  it("un cambio o un comentario la deja pendiente; el contexto no", () => {
    expect(estadoDeFicha([bien, bien, leerAporte({ nasa: "CAMBIAR" })], true)).toBe("CON_COMENTARIOS")
    expect(estadoDeFicha([bien, leerAporte({ espanol: "BIEN", comentarioEspanol: "También rancho" })], true)).toBe("CON_COMENTARIOS")
    expect(estadoDeFicha([bien, leerAporte({ contexto: "Mi abuela contaba…" })], true)).toBe("ACEPTADA")
  })
  it("omitir no cuenta y borra lo demás", () => {
    const o = leerAporte({ omitida: true, nasa: "CAMBIAR", contexto: "algo" })
    expect(o).toMatchObject({ nasa: null, contexto: null, omitida: true })
    expect(estadoDeFicha([bien, o], true)).toBe("ACEPTADA")
    expect(aporteVacio(o)).toBe(false)
    expect(aporteVacio(leerAporte(null))).toBe(true)
  })
  it("la forma sugerida solo va cuando se pide cambiar", () => {
    expect(leerAporte({ nasa: "BIEN", formaSugerida: "Yat" }).formaSugerida).toBeNull()
    expect(leerAporte({ nasa: "CAMBIAR", formaSugerida: " Yat " }).formaSugerida).toBe("Yat")
  })
})
