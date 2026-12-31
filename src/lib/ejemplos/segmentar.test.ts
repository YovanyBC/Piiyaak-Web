import { describe, expect, it } from "vitest"
import { adaptarPalabra, analizarFrase, raizEquivalente, esSeparada, habladaDesde, segmentarPalabra, separadaDesde, type Diccionario } from "./segmentar"

const dic: Diccionario = {
  raices: [
    { forma: "Yat", fichaId: "casa", territorioId: "wila" },
    { forma: "Wula", fichaId: "grande", territorioId: "wila" },
    { forma: "Wala", fichaId: "grande", territorioId: "toribio" },
    { forma: "Uy", fichaId: "ver", territorioId: "wila" },
    { forma: "Uy", fichaId: "encontrar", territorioId: "wila" },
    { forma: "a'", fichaId: "marca-a", territorioId: "wila" },
    { forma: "Uh", fichaId: "aguila", territorioId: "wila" },
    { forma: "Uh", fichaId: "sembrar", territorioId: "wila", clase: "V" },
    { forma: "Piiy", fichaId: "aprender", territorioId: "wila", clase: "V" },
    { forma: "Deh", fichaId: "dormir", territorioId: "wila", clase: "V" },
    { forma: "Ũ'", fichaId: "comer", territorioId: "wila", clase: "V" },
  ],
  morfemas: [
    { id: "m-a-est", forma: "a'", formaCorta: "'", grupo: "persona", significado: "él / ella (estado)", territorioId: null, fichaId: "marca-a" },
    { id: "m-a-top", forma: "a'", formaCorta: null, grupo: "caso", significado: "tema", territorioId: null },
    { id: "m-mee", forma: "mee", formaCorta: "me", grupo: "negacion", significado: "no", territorioId: "wila" },
    { id: "m-uh", forma: "uh", formaCorta: null, grupo: "caso", significado: "pieza de prueba", territorioId: null },
    { id: "m-pa", forma: "pa", formaCorta: null, grupo: "modo", significado: "pieza de prueba", territorioId: null },
    { id: "m-gu", forma: "gu", formaCorta: null, grupo: "modo", significado: "pieza de prueba", territorioId: null },
    { id: "m-th", forma: "thu", formaCorta: "th", grupo: "persona", significado: "yo", territorioId: null },
    { id: "m-thaw", forma: "tha'w", formaCorta: null, grupo: "persona", significado: "nosotros", territorioId: null },
    { id: "m-int", forma: "ç", formaCorta: null, grupo: "fase", significado: "en curso", territorioId: null },
    { id: "m-we", forma: "wẽ", formaCorta: null, grupo: "voluntad", significado: "querer", territorioId: null },
    { id: "m-ayer", forma: "ku'", formaCorta: "k", grupo: "tiempo", significado: "ayer", territorioId: "wila" },
    { id: "m-pres", forma: "'", formaCorta: null, grupo: "tiempo", significado: "lo hace", territorioId: "wila" },
    { id: "m-pues", forma: "tx", formaCorta: null, grupo: "modo", significado: "pues", territorioId: "wila" },
    { id: "m-txi", forma: "txi", formaCorta: "tx", grupo: "persona", significado: "ellos (otros territorios)", territorioId: null },
    { id: "m-lej", forma: "ku'", formaCorta: "ku / k", grupo: "tiempo", significado: "pasado lejano", territorioId: "wila" },
    { id: "m-pos", forma: "n", formaCorta: null, grupo: "fase", significado: "ya en posición", territorioId: "wila" },
    { id: "m-hacia", forma: "na", formaCorta: "n", grupo: "caso", significado: "hacia", territorioId: null },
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
    expect(segmentarPalabra("Uy", dic, "wila")).toEqual([{ texto: "Uy", tipo: "raiz", fichaId: null }])
    expect(segmentarPalabra("Zzz", dic, "wila")[0]!.tipo).toBe("desconocido")
  })
  it("una palabra del diccionario no se toma como sufijo; al comienzo no se parte en piezas cortas", () => {
    expect(segmentarPalabra("Uh", dic, "wila")).toEqual([{ texto: "Uh", tipo: "raiz", fichaId: null }])
    expect(segmentarPalabra("Pagu", dic, "wila")).toEqual([{ texto: "Pagu", tipo: "desconocido" }])
  })
  it("patrones de los verbos", () => {
    const v = (f: string) => segmentarPalabra(f, dic, "wila").map((x) => `${x.texto}:${x.tipo}:${x.fichaId ?? x.morfemaId ?? ""}`)
    expect(v("Piiyaçth")).toEqual(["Piiy:raiz:aprender", "a:union:", "ç:morfema:m-int", "th:morfema:m-th"])
    expect(v("Deewẽth")).toEqual(["Dee:raiz:dormir", "wẽ:morfema:m-we", "th:morfema:m-th"])
    expect(v("Ũ'thã'w")).toEqual(["Ũ':raiz:comer", "thã'w:morfema:m-thaw"])
    expect(v("Uhth")).toEqual(["Uh:raiz:sembrar", "th:morfema:m-th"]) // homónimo: el sufijo de verbo decide
    expect(segmentarPalabra("Piiyk", dic, "wila")[1]!.morfemaId).toBe("m-k") // al final, k = él/ella
  })
  it("en la versión separada, la vocal de unión y el saltillo van con la raíz", () => {
    expect(separadaDesde(analizarFrase("Piiyaçth", dic, "wila"), dic)).toBe("Piiya ç thu")
    const d2 = { ...dic, morfemas: [...dic.morfemas, { id: "m-pres", forma: "'", formaCorta: null, grupo: "tiempo", significado: "presente", territorioId: "wila" }] }
    expect(separadaDesde(analizarFrase("Uhaçth", d2, "wila"), d2)).toBe("Uha ç thu")
  })
  it("reglas confirmadas de Kwẽe Zi'j", () => {
    const v = (f: string) => segmentarPalabra(f, dic, "wila").map((x) => `${x.texto}:${x.tipo === "union" ? "u" : (x.fichaId ?? x.morfemaId ?? "")}`)
    expect(v("Piiya'th")).toEqual(["Piiy:aprender", "a:u", "':m-pres", "th:m-th"])
    expect(v("Dehe'thtx")).toEqual(["Deh:dormir", "e:u", "':m-pres", "th:m-th", "tx:m-pues"])
    expect(v("Dehkuk")).toEqual(["Deh:dormir", "ku:m-lej", "k:m-k"])
    expect(v("Dehn")).toEqual(["Deh:dormir", "n:m-pos"])
  })
  it("a' en medio de la frase es el tema; al final, está", () => {
    const a = analizarFrase("Yata' wula'", dic, "wila")
    expect(a[0]!.segmentos[1]!.morfemaId).toBe("m-a-top")
    expect(a[1]!.segmentos[1]!.morfemaId).toBe("m-a-est")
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
    expect(adaptarPalabra(s, { formaEn: (id) => (id === "grande" ? "Wala" : null) })).toEqual({ texto: "wala'", adaptada: true })
    expect(adaptarPalabra(s, { formaEn: () => null }).adaptada).toBe(false)
  })
  it("Tierradentro: cambia la raíz y también el sufijo de persona", () => {
    const segs = [
      { texto: "Theg", tipo: "raiz" as const, fichaId: "mirar" },
      { texto: "u", tipo: "union" as const },
      { texto: "ç", tipo: "morfema" as const, morfemaId: "m-int" },
      { texto: "th", tipo: "morfema" as const, morfemaId: "m-th" },
    ]
    const a = { formaEn: () => "Thẽg", origen: () => ["Theg"], morfemaEn: (id: string) => (id === "m-th" ? "thu" : undefined) }
    expect(adaptarPalabra(segs, a)).toEqual({ texto: "Thẽguçthu", adaptada: true })
    // Misma raíz allá: igual cambia el sufijo.
    expect(adaptarPalabra(segs, { ...a, formaEn: () => "Theg" }).texto).toBe("Theguçthu")
    // Sin forma en ese territorio no se inventa nada.
    expect(adaptarPalabra(segs, { ...a, formaEn: () => null })).toEqual({ texto: "Theguçth", adaptada: false })
    // Toribío registra «Thegya», con terminación: no se arma «Thegyauçth».
    expect(adaptarPalabra(segs, { ...a, formaEn: () => "Thegya" })).toEqual({ texto: "Theguçth", adaptada: false, imposible: true })
  })
  it("la raíz conserva su variante y su mayúscula", () => {
    expect(raizEquivalente("theg", ["Theg"], "Thẽg")).toBe("thẽg")
    expect(raizEquivalente("Dee", ["Deh"], "Dẽh")).toBe("Dẽẽ")
    expect(raizEquivalente("Yat", ["Theg"], "Thẽg")).toBeNull()
  })
})
