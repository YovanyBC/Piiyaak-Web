import { describe, expect, it } from "vitest"
import { adaptarPalabra, analizarFrase, esSeparada, habladaDesde, segmentarPalabra, separadaDesde, type Diccionario } from "./segmentar"

const dic: Diccionario = {
  raices: [
    { forma: "Yat", fichaId: "casa", territorioId: "wila" },
    { forma: "Wula", fichaId: "grande", territorioId: "wila" },
    { forma: "Wala", fichaId: "grande", territorioId: "toribio" },
    { forma: "Uy", fichaId: "ver", territorioId: "wila" },
    { forma: "Uy", fichaId: "encontrar", territorioId: "wila" },
    { forma: "a'", fichaId: "marca-a", territorioId: "wila" },
  ],
  morfemas: [
    { id: "m-a-est", forma: "a'", formaCorta: "'", grupo: "persona", significado: "él / ella (estado)", territorioId: null },
    { id: "m-a-top", forma: "a'", formaCorta: null, grupo: "caso", significado: "tema", territorioId: null },
    { id: "m-mee", forma: "mee", formaCorta: "me", grupo: "negacion", significado: "no", territorioId: "wila" },
    { id: "m-k", forma: "ku", formaCorta: "k", grupo: "persona", significado: "él / ella (acción)", territorioId: null },
  ],
}

describe("segmentar", () => {
  it("Yata' = Yat + a'", () => {
    expect(segmentarPalabra("Yata'", dic, "wila")).toEqual([
      { texto: "Yat", tipo: "raiz", fichaId: "casa" },
      { texto: "a'", tipo: "morfema", morfemaId: "m-a-est" },
    ])
  })
  it("wula' = wula + ' (forma corta)", () => {
    const s = segmentarPalabra("wula'", dic, "wila")
    expect(s.map((x) => x.texto)).toEqual(["wula", "'"])
    expect(s[0]!.fichaId).toBe("grande")
  })
  it("meea' = mee + a'", () => {
    const s = segmentarPalabra("meea'", dic, "wila")
    expect(s.map((x) => [x.texto, x.morfemaId])).toEqual([["mee", "m-mee"], ["a'", "m-a-est"]])
  })
  it("homónimos sin enlazar; lo desconocido queda marcado", () => {
    expect(segmentarPalabra("Uy", dic, "wila")).toEqual([{ texto: "Uy", tipo: "desconocido" }])
    expect(segmentarPalabra("Zzz", dic, "wila")[0]!.tipo).toBe("desconocido")
  })
  it("hablada ↔ separada", () => {
    expect(esSeparada("Yata' wula'", dic)).toBe(false)
    expect(esSeparada("Yat a' wula a'", dic)).toBe(true)
    const h = analizarFrase("Yata' wula'", dic, "wila")
    expect(separadaDesde(h, dic)).toBe("Yat a' wula a'")
    expect(habladaDesde(analizarFrase("Yat a' wula a'", dic, "wila"), dic)).toBe("Yata' wula'")
  })
  it("en Toribío se muestra con la forma del territorio", () => {
    const s = segmentarPalabra("wula'", dic, "wila")
    expect(adaptarPalabra(s, (id) => (id === "grande" ? "Wala" : null))).toEqual({ texto: "wala'", adaptada: true })
    expect(adaptarPalabra(s, () => null).adaptada).toBe(false)
  })
})
