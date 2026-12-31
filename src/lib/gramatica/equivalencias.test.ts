import { describe, expect, it } from "vitest"
import { adaptarPalabra, type Segmento } from "@/lib/ejemplos/segmentar"
import { EQUIVALENCIAS, TEMA_TIERRADENTRO, comparar, piezaEn } from "./equivalencias"

// Una palabra de Kwẽe Zi'j en piezas: "Thẽg√ u~ '|tiempo|PRES th|persona|1S.ASER"
const segs = (s: string): Segmento[] =>
  s.split(" ").map((x) => {
    if (x.endsWith("√")) return { texto: x.slice(0, -1), tipo: "raiz", fichaId: "f" }
    if (x.endsWith("~")) return { texto: x.slice(0, -1), tipo: "union" }
    const [texto, ...r] = x.split("|")
    return { texto: texto!, tipo: "morfema", morfemaId: r.join("|") }
  })
const en = (terr: string, forma: string, piezas: string, origen: string[] = []) => {
  const r = adaptarPalabra(segs(piezas), {
    formaEn: () => forma,
    origen: () => origen,
    morfemaEn: (id, ctx) => piezaEn(id, terr, ctx.previo, ctx.antes),
    temaEn: (raiz, sig) => (terr === "tierradentro" && /PRES|PROC/.test(sig) ? (TEMA_TIERRADENTRO[raiz.toLowerCase()] ?? null) : null),
  })
  return r.imposible ? null : r.texto
}
const YO = "th|persona|1S.ASER", EL = "k|persona|3S.PD.ASER", ELLOS = "ç|persona|3P", PRES = "'|tiempo|PRES", PROC = "ç|fase|PROC"

describe("equivalencias entre territorios", () => {
  it("Tierradentro: las formas que dio el equipo", () => {
    expect(en("tierradentro", "Thẽg", `Thẽg√ u~ ${PROC} ${YO}`)).toBe("Thẽguçthu")
    expect(en("tierradentro", "Theg", `Thẽg√ wẽe|voluntad|VOL ${YO}`, ["Thẽg"])).toBe("Thegwẽethu")
  })
  it("Tierradentro: igual que los ejemplos del diccionario", () => {
    expect(en("tierradentro", "Aw", `Aw√ u~ ${PROC} ${YO}`)).toBe("Awuçthu")
    expect(en("tierradentro", "Avx", `Avx√ i~ ${PRES} ${EL}`)).toBe("Avxi'k")
    expect(en("tierradentro", "Kiite", `Kiite√ ${PRES} ${ELLOS}`)).toBe("Kiite'tx")
    expect(en("tierradentro", "Atxaja", `Atxaja√ ${PROC} ${EL}`)).toBe("Atxajaça'")
    expect(en("tierradentro", "Avx", "Avx√ nu|modo|PROH")).toBe("Avxnu")
    expect(en("tierradentro", "Deh", "Deh√ ya'|derivacion-verbo|FIN")).toBe("Dehya'")
  })
  it("Caldono: igual que los ejemplos del libro", () => {
    expect(en("caldono", "Um", `Um√ u~ ${PRES} ${YO}`)).toBe("Umuth")
    expect(en("caldono", "Um", `Um√ ${YO}`)).toBe("Umthu")
    expect(en("caldono", "Um", `Um√ ${EL}`)).toBe("Umku")
    expect(en("caldono", "Wete", `Wete√ ${YO}`)).toBe("Weteth")
    expect(en("caldono", "Wete", `Wete√ ${EL}`)).toBe("Wetek")
    expect(en("caldono", "Um", `Um√ u~ ${PROC} ${EL}`)).toBe("Umuça'")
    expect(en("caldono", "Um", `Um√ txi'|tiempo|REC ${YO}`)).toBe("Umkith")
    expect(en("caldono", "Um", `Um√ ku'|tiempo|PAS ${YO}`)).toBe("Umkuth")
    expect(en("caldono", "Um", `Um√ mee|negacion|NEG ku'|tiempo|PAS ${YO}`)).toBe("Ummekuth")
    expect(en("caldono", "Um", `Um√ wẽe|voluntad|VOL ${YO}`)).toBe("Umwẽth")
    expect(en("caldono", "Um", "Um√ n|fase|GER")).toBe("Umna")
    expect(en("caldono", "Ũs", "Ũs√ a'|persona|3S.PE.ASER")).toBe("Ũsa'")
  })
  it("la raíz toma la vocal que trae el diccionario de Tierradentro", () => {
    expect(en("tierradentro", "Aph", `Aph√ a~ ${PRES} ${EL}`)).toBe("Aphaa'k")
    expect(en("tierradentro", "Ũ'", `Ũ'wẽ√ ${PRES} ${EL}`)).toBe("Ũ'wa'k")
  })
  it("Piya es una raíz en Tierradentro: también se conjuga", () => {
    const r = (raicesSolas: boolean) =>
      adaptarPalabra(segs(`Piiy√ a~ ${PROC} ${YO}`), {
        formaEn: () => "Piya",
        morfemaEn: (id, ctx) => piezaEn(id, "tierradentro", ctx.previo, ctx.antes),
        temaEn: (x) => TEMA_TIERRADENTRO[x.toLowerCase()] ?? null,
        raicesSolas,
      })
    expect(r(true).texto).toBe("Piyaaçthu")
    expect(r(false).imposible).toBe(true)
  })
  it("si no se conoce el equivalente, no se inventa", () => {
    expect(en("caldono", "Deh", "Deh√ ku|tiempo|PAS 'w|persona|2P")).toBeNull()
    // Propuesta del equipo (31-12-2026), por confirmar.
    expect(en("tierradentro", "Deh", "Deh√ ku|tiempo|PAS 'w|persona|2P")).toBe("Dehku'kwe")
    expect(en("tierradentro", "Deh", `Deh√ ii|fase|AUN ${YO}`)).toBeNull()
    expect(en("caldono", "Deh", `Deh√ e~ ${PRES} ${YO} tx|modo|PUES`)).toBeNull()
    expect(piezaEn("caso|NO-EXISTE", "caldono", "a", null)).toBeNull()
    expect(piezaEn("modo|IMP", "caldono", "", null)).toBeNull()
  })
  it("cada clave aparece una sola vez y cada celda con ejemplo dice la página", () => {
    const claves = EQUIVALENCIAS.flatMap((e) => e.claves)
    expect(new Set(claves).size).toBe(claves.length)
    expect(new Set(EQUIVALENCIAS.map((e) => e.id)).size).toBe(EQUIVALENCIAS.length)
    for (const e of EQUIVALENCIAS) for (const c of [e.caldono, e.tierradentro]) if (c?.ejemplo) expect(c.pag, e.id).toBeTruthy()
  })
  it("dice qué falta en cada lado", () => {
    const r = comparar()
    expect(r.soloKwe.map((e) => e.id)).toEqual(["todavia", "estaba", "pues"])
    expect(r.faltanEnKwe.map((e) => e.id)).toContain("terminado")
    expect(r.soloTierradentro.map((e) => e.id)).toEqual(["ciertamente", "hay-que"])
  })
})
