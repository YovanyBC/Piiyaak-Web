import { describe, it, expect } from "vitest"
import { claveExacta, matchAudioFiles, matchIllustrationFiles, normalizeStem, separarPista } from "./bulk-match"

const WORDS = [
  { id: "w1", spanish: "Casa", nasaYuwe: "Yat" },
  { id: "w2", spanish: "Agua", nasaYuwe: "Yu'" },
  { id: "w3", spanish: "Luna", nasaYuwe: "A'te" },
]

describe("matchIllustrationFiles", () => {
  it("matchea por español o nasa yuwe sin importar acentos ni mayúsculas", () => {
    const { matched, unmatched } = matchIllustrationFiles(
      [{ name: "casa.png" }, { name: "YAT.webp" }, { name: "Água.jpg" }],
      WORDS
    )
    expect(matched.map((m) => m.wordId)).toEqual(["w1", "w1", "w2"])
    expect(unmatched).toEqual([])
  })

  it("matchea por extensión cualquiera y apóstrofes", () => {
    const { matched } = matchIllustrationFiles([{ name: "a'te.jpeg" }], WORDS)
    expect(matched[0]).toMatchObject({ wordId: "w3" })
  })

  it("guiones y guiones bajos valen como espacios (nombres de archivo)", () => {
    const { matched } = matchIllustrationFiles([{ name: "e2e-casa-grande_1.png" }], [
      { id: "w1", spanish: "E2E Casa Grande 1", nasaYuwe: "Yat" },
    ])
    expect(matched).toHaveLength(1)
  })

  it("sin coincidencia no se adivina", () => {
    const { matched, unmatched } = matchIllustrationFiles([{ name: "perro.png" }], WORDS)
    expect(matched).toEqual([])
    expect(unmatched).toEqual([{ file: { name: "perro.png" }, reason: "sin coincidencia" }])
  })

  it("ambiguo (misma forma en dos fichas) no se adivina", () => {
    const dupes = [
      ...WORDS,
      { id: "w9", spanish: "Casa", nasaYuwe: "Yat2" },
    ]
    const { matched, unmatched } = matchIllustrationFiles([{ name: "casa.png" }], dupes)
    expect(matched).toEqual([])
    expect(unmatched).toEqual([{ file: { name: "casa.png" }, reason: "ambiguo" }])
  })

  it("nombre vacío o sin stem no matchea", () => {
    const { unmatched } = matchIllustrationFiles([{ name: ".png" }, { name: "" }], WORDS)
    expect(unmatched).toHaveLength(2)
  })

  it("normalizeStem: extensión, separadores, diacríticos y caso", () => {
    expect(normalizeStem("Mi_Casa-Grande.PNG")).toBe("mi casa grande")
    expect(normalizeStem("camión.jpg")).toBe("camion")
    expect(normalizeStem("Yu'")).toBe("yu'")
    expect(normalizeStem("  ")).toBe("")
  })
})

describe("matchAudioFiles (audios)", () => {
  const words = [
    { id: "luna", spanish: "Luna", nasaYuwe: "A'te" },
    { id: "mes", spanish: "Mes", nasaYuwe: "A'te" },
    { id: "limpio", spanish: "Limpio", nasaYuwe: "Ate" },
    { id: "aguila", spanish: "Águila", nasaYuwe: "Uh" },
    { id: "sembrar", spanish: "Sembrar", nasaYuwe: "Uh" },
    { id: "comer", spanish: "Comer", nasaYuwe: "Ũ'" },
    { id: "ec", spanish: "Prueba", nasaYuwe: "E'ç" },
  ]
  it("no distingue mayúsculas pero sí saltillo y tildes", () => {
    expect(claveExacta("E'Ç")).toBe(claveExacta("e'ç"))
    expect(claveExacta("A’te")).toBe(claveExacta("a'te"))
    expect(claveExacta("A'te")).not.toBe(claveExacta("Ate"))
  })
  it("separa la pista en español", () => {
    expect(separarPista("Uh (águila).mp3")).toEqual({ forma: "Uh", pista: "águila" })
  })
  it("homónimos: el mismo audio a todas, o solo a la de la pista", () => {
    const r = matchAudioFiles(
      [{ name: "A'te.mp3" }, { name: "ate.mp3" }, { name: "Uh (águila).mp3" }, { name: "ũ'.ogg" }, { name: "E'Ç.mp3" }],
      words
    )
    expect(r[0]!.wordIds.sort()).toEqual(["luna", "mes"])
    expect(r[1]!.wordIds).toEqual(["limpio"])
    expect(r[2]!.wordIds).toEqual(["aguila"])
    expect(r[3]!.wordIds).toEqual(["comer"])
    expect(r[4]!.wordIds).toEqual(["ec"])
  })
})
