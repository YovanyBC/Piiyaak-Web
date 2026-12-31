import { describe, expect, it, vi } from "vitest"
import { actualizarEjemplosDeForma, actualizarEjemplosSeguro, ejemplosDesactualizados } from "./actualizar-forma"

const segs = (raiz: string) => [
  { texto: raiz, tipo: "raiz", fichaId: "mirar" },
  { texto: "wẽe", tipo: "morfema", morfemaId: "q" },
  { texto: "th", tipo: "morfema", morfemaId: "yo" },
]
function base(ejemplos: unknown[], formas = ["Thẽg"]) {
  return {
    escritura: { findMany: vi.fn(async () => formas.map((forma) => ({ forma, fichaId: "mirar", territorioId: "wila" }))) },
    ejemplo: { findMany: vi.fn(async () => ejemplos), update: vi.fn(async () => ({})) },
    piezaFrase: { updateMany: vi.fn(async () => ({})) },
  }
}
const cambio = { fichaId: "mirar", territorioId: "wila", antes: "Theg", despues: "Thẽg" }

describe("los ejemplos siguen la escritura de su ficha", () => {
  it("cambia la raíz en la frase hablada, en la separada y en la pieza", async () => {
    const db = base([
      { id: "e1", lenta: "Yat a's theg wẽe thu", rapida: "Yata's thegwẽeth.", estado: "VALIDADO", piezas: [{ orden: 0, texto: "Yata's", fichaId: "casa", segmentos: null }, { orden: 1, texto: "thegwẽeth", fichaId: "mirar", segmentos: segs("theg") }] },
      { id: "e2", lenta: "Theg", rapida: null, estado: "SEGUN_FUENTE", piezas: [{ orden: 0, texto: "Theg", fichaId: "mirar", segmentos: null }] },
    ])
    expect(await actualizarEjemplosDeForma(db as never, cambio)).toBe(2)
    expect(db.ejemplo.update).toHaveBeenCalledWith({ where: { id: "e1" }, data: { lenta: "Yat a's thẽg wẽe thu", rapida: "Yata's thẽgwẽeth.", estado: "SEGUN_FUENTE" } })
    expect(db.ejemplo.update).toHaveBeenCalledWith({ where: { id: "e2" }, data: { lenta: "Thẽg" } })
    expect(db.piezaFrase.updateMany).toHaveBeenCalledTimes(2)
    expect(db.piezaFrase.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { ejemploId: "e1", orden: 1 } }))
  })
  it("no toca nada si la forma anterior sigue vigente (formas separadas) o si es la misma", async () => {
    const db = base([], ["Pa'j", "Kũh"])
    expect(await actualizarEjemplosDeForma(db as never, { ...cambio, antes: "Pa'j, kũh", despues: "Pa'j" })).toBe(0)
    expect(db.ejemplo.findMany).not.toHaveBeenCalled()
    expect(await actualizarEjemplosDeForma(db as never, { ...cambio, despues: "theg" })).toBe(0)
  })
  it("encuentra los que quedaron con la escritura anterior", async () => {
    const e = (t: string) => ({ id: t, lenta: t, rapida: null, territorioId: "wila", piezas: [{ texto: t, fichaId: "mirar", segmentos: null }] })
    const r = await ejemplosDesactualizados(base([e("Theg"), e("Thẽg"), e("Uy")]) as never)
    expect(r).toEqual([{ fichaId: "mirar", territorioId: "wila", antes: "Theg", despues: "Thẽg", ejemplos: ["Theg"] }])
  })
  it("la versión segura nunca falla", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    expect(await actualizarEjemplosSeguro({} as never, cambio)).toBe(0)
  })
})
