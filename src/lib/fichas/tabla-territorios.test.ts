import { describe, expect, it } from "vitest"
import { aCsv, contarVacios, filtrarTabla, type FilaTabla } from "./tabla-territorios"

const e = (forma: string, audio = false) => [{ id: forma, forma, audio, principal: false }]
const filas: FilaTabla[] = [
  { id: "1", codigo: "C-1", spanish: "Acariciar", otras: ["Mimar"], categoria: "verbo", formas: { toribio: e("Da'kxya"), tierradentro: e("Da'kh") } },
  { id: "2", codigo: "C-2", spanish: "Árbol", otras: [], categoria: "sustantivo", formas: { wila: e("Fxtuu", true), tierradentro: e("Fxtũ") } },
  { id: "3", codigo: "C-3", spanish: "Acelga", otras: [], categoria: null, formas: { toribio: e("=Txha") } },
]
const ids = (f: Parameters<typeof filtrarTabla>[1]) => filtrarTabla(filas, f).map((x) => x.id)

describe("tabla de fichas por territorio", () => {
  it("lo que está en Tierradentro y falta en Kwẽe Zi'j", () => {
    expect(ids({ tiene: ["tierradentro"], falta: ["wila"] })).toEqual(["1"])
    expect(ids({ falta: ["wila"] })).toEqual(["1", "3"])
  })
  it("busca sin tildes en español, en otras traducciones y en Nasa Yuwe", () => {
    expect(ids({ q: "arbol" })).toEqual(["2"])
    expect(ids({ q: "mimar" })).toEqual(["1"])
    expect(ids({ q: "da’kh" })).toEqual(["1"])
    expect(ids({ q: "fxtu" })).toEqual(["2"])
  })
  it("filtra por categoría, sin categoría y sin audio", () => {
    expect(ids({ categoria: "verbo" })).toEqual(["1"])
    expect(ids({ categoria: "-" })).toEqual(["3"])
    expect(ids({ sinAudio: "wila" })).toEqual([])
    expect(ids({ sinAudio: "tierradentro" })).toEqual(["1", "2"])
  })
  it("cuenta los vacíos", () => {
    expect(contarVacios(filas, ["wila", "toribio"])).toEqual({ wila: 2, toribio: 1 })
  })
  it("la lista para Excel no deja fórmulas", () => {
    const csv = aCsv(filas, [{ id: "wila", nombre: "Kwẽe Zi'j" }, { id: "toribio", nombre: "Toribío" }], (c) => c)
    expect(csv.split("\r\n")).toHaveLength(4)
    expect(csv).toContain("C-3;Acelga;;;'=Txha")
  })
})
