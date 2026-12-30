import { describe, expect, it, vi } from "vitest"
import { cargarDiccionario, completarPiezas, proponerVersiones } from "./piezas"
import type { Diccionario } from "./segmentar"

const dic: Diccionario = {
  raices: [
    { forma: "Yat", fichaId: "casa", territorioId: "wila" },
    { forma: "Wula", fichaId: "grande", territorioId: "wila" },
  ],
  morfemas: [
    { id: "m-a", forma: "a'", formaCorta: "'", grupo: "persona", significado: "es / está", territorioId: null },
    { id: "m-mee", forma: "mee", formaCorta: null, grupo: "negacion", significado: "no", territorioId: "wila" },
  ],
}

describe("piezas de un ejemplo", () => {
  it("enlaza la raíz y guarda los sufijos", () => {
    const r = completarPiezas(
      [
        { texto: "Yata'", fichaId: null, escrituraId: null },
        { texto: "meea'", fichaId: null, escrituraId: null },
      ],
      dic,
      "wila"
    )
    expect(r[0]).toMatchObject({ fichaId: "casa", morfemas: "m-a" })
    expect(r[1]).toMatchObject({ fichaId: null, morfemas: "m-mee m-a" })
    expect(r[0]!.segmentos).toHaveLength(2)
  })
  it("una palabra entera sin sufijos no guarda piezas", () => {
    const r = completarPiezas([{ texto: "Yat", fichaId: "casa", escrituraId: "e1" }], dic, "wila")
    expect(r[0]).toMatchObject({ fichaId: "casa", escrituraId: "e1", segmentos: null, morfemas: null })
  })
  it("propone la versión que falta", () => {
    expect(proponerVersiones("Yata' wula'", null, dic, "wila")).toEqual({ lenta: "Yat a' wula a'", rapida: "Yata' wula'", propuesta: true })
    expect(proponerVersiones("Yat a' wula a'", null, dic, "wila")).toEqual({ lenta: "Yat a' wula a'", rapida: "Yata' wula'", propuesta: true })
    expect(proponerVersiones("Yat", null, dic, "wila").propuesta).toBe(false)
    expect(proponerVersiones("Yata'", null, dic, "wila")).toEqual({ lenta: "Yata'", rapida: null, propuesta: false })
    expect(proponerVersiones("x", "y", dic, "wila")).toEqual({ lenta: "x", rapida: "y", propuesta: false })
  })
  it("carga raíces sin espacios y morfemas", async () => {
    const db = {
      escritura: { findMany: vi.fn().mockResolvedValue([{ forma: "Yat", fichaId: "casa", territorioId: "wila" }, { forma: "Wẽe ũs", fichaId: "x", territorioId: "wila" }]) },
      morfema: { findMany: vi.fn().mockResolvedValue(dic.morfemas) },
    }
    const d = await cargarDiccionario(db as never, true)
    expect(d.raices).toHaveLength(1)
    expect(d.morfemas).toHaveLength(2)
  })
})
