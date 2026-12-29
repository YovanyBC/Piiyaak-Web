import { describe, it, expect } from "vitest"
import { agruparEscrituras, type FichaPublica } from "./ficha-publica"

const s = (tipo: "VALIDADO" | "SEGUN_FUENTE", fuente = "F") => ({ tipo, texto: tipo, fuente: tipo === "VALIDADO" ? null : fuente })
const e = (forma: string, id: string, principal = false, tipo: "VALIDADO" | "SEGUN_FUENTE" = "SEGUN_FUENTE"): FichaPublica["escrituras"][number] => ({
  id: `e-${id}-${forma}`,
  forma,
  territorio: `${id} (nombre largo)`,
  territorioId: id,
  territorioCorto: id,
  referencia: null,
  audios: [],
  alfabeto: "unificado",
  principal,
  sello: s(tipo),
})

describe("agruparEscrituras", () => {
  it("una sola línea para los territorios que escriben igual", () => {
    const g = agruparEscrituras([e("Ya'ja", "wila", true), e("Ya'ja", "tierradentro"), e("Ya'ja", "toribio"), e("Yaja", "caldono")])
    expect(g.principal?.territorios.map((t) => t.id)).toEqual(["wila", "tierradentro", "toribio"])
    expect(g.otras).toHaveLength(1)
    expect(g.otras[0]).toMatchObject({ forma: "Yaja", territorios: [{ id: "caldono", corto: "caldono" }] })
  })
  it("con «Mi territorio», su forma pasa a ser la principal", () => {
    const g = agruparEscrituras([e("Ya'ja", "wila", true), e("Yaja", "caldono")], "caldono")
    expect(g.principal?.forma).toBe("Yaja")
    expect(g.otras.map((o) => o.forma)).toEqual(["Ya'ja"])
    expect(agruparEscrituras([e("Ya'ja", "wila", true)], "toribio").principal?.forma).toBe("Ya'ja")
  })
  it("el sello del grupo es «validado» solo si todas lo están", () => {
    const g = agruparEscrituras([e("A", "x", true, "VALIDADO"), e("B", "y", false, "VALIDADO"), e("B", "z", false, "SEGUN_FUENTE")])
    expect(g.principal?.sello.tipo).toBe("VALIDADO")
    expect(g.otras[0]?.sello.tipo).toBe("SEGUN_FUENTE")
  })
})
