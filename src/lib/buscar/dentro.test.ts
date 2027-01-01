import { describe, expect, it } from "vitest"
import { armarIndice, entradasDeEjemplo } from "./dentro"
import { buscarEnIndice, recorte, type EntradaIndice } from "./en-indice"
import { conjugar } from "@/lib/gramatica/conjugaciones"

const db = {
  formaGramatical: { findMany: async () => [{ forma: "Kpiiya'jnas", significado: "el que enseña", rasgos: null, escritura: { fichaId: "piiy" } }] },
  ficha: {
    findMany: async () => [
      { id: "piiy", claseVerbo: "ACCION", vocalImperfectivo: "a", raizLarga: "piiya", glosas: [{ texto: "Aprender" }], escrituras: [{ forma: "Piiy", principal: true }] },
    ],
  },
  escritura: {
    findMany: async () => [
      { fichaId: "seh", forma: "Sëhnxa", rasgos: { significado: "Bajar en diagonal" } },
      { fichaId: "piiy", forma: "Piiy", rasgos: null },
    ],
  },
  ejemplo: {
    findMany: async () => [
      { lenta: "Taaluul a' dee wẽe a'", rapida: "Taaluula' deewẽ'", es: "El abuelo quiere dormir.", piezas: [{ texto: "Taaluul", fichaId: "abuelo" }, { texto: "a'", fichaId: null }, { texto: "dee", fichaId: "deh" }] },
      { lenta: "Piiya'th", rapida: null, es: "Aprendo", piezas: [{ texto: "Piiya'th", fichaId: "piiy" }] },
    ],
  },
  dictionaryWord: {
    findMany: async () => [
      { id: "tulpa", culturalContext: "Alrededor del fogón los mayores cuentan historias. (Propuesta PIIYAAK, pendiente de validación.)" },
    ],
  },
}

describe("buscar dentro de las fichas", async () => {
  const indice = (await armarIndice(db as never)) as EntradaIndice[]
  const buscar = (q: string) => buscarEnIndice(indice, q)

  it("Piiyaak lleva a Piiy, y no a las fichas con el sello PIIYAAK", () => {
    const r = buscar("Piiyaak")
    expect([...r.keys()]).toEqual(["piiy"])
    expect(r.get("piiy")![0]).toMatchObject({ tipo: "conjugacion", texto: "Piiyaak", detalle: "aprendamos, vamos a aprender", peso: 0.5 })
    expect(buscar("aprendamos").get("piiy")![0]!.texto).toBe("Piiyaak")
    expect(buscar("quiero").size).toBe(0)
  })
  it("encuentra conjugaciones sin apóstrofo ni tilde, y formas por su significado", () => {
    expect(buscar("piiyath").get("piiy")![0]!.texto).toBe("Piiya'th")
    expect(buscar("piiyweeth").get("piiy")![0]!.texto).toBe("Piiywẽeth")
    expect(buscar("enseña").get("piiy")![0]!.texto).toBe("Kpiiya'jnas")
  })
  it("una palabra de un ejemplo lleva a la ficha de su raíz", () => {
    expect([...buscar("deewe").keys()]).toEqual(["deh"])
    expect([...buscar("taaluula").keys()]).toEqual(["abuelo"])
    const e = entradasDeEjemplo({ lenta: "Dehth", rapida: null, es: "Acabo de dormir", piezas: [{ texto: "Dehth", fichaId: "deh" }] })
    expect(buscarEnIndice(e, "dormir").has("deh")).toBe(true)
  })
  it("lo que una forma quiere decir en otro territorio lleva a su ficha", () => {
    expect(buscar("diagonal").get("seh")![0]).toMatchObject({ texto: "Sëhnxa", detalle: "Bajar en diagonal" })
  })
  it("el contexto cultural se encuentra por el comienzo de la palabra y se recorta", () => {
    expect(buscar("fogon").get("tulpa")![0]).toMatchObject({ tipo: "contexto" })
    expect(buscar("ogon").has("tulpa")).toBe(false)
    expect(buscar("propuesta").has("tulpa")).toBe(false)
    expect(recorte("uno dos tres cuatro", "tres", 4)).toContain("tres")
  })
})

describe("conjugar", () => {
  it("arma la invitación como las confirmadas", () => {
    const inv = (forma: string, v: string) => conjugar({ forma, claseVerbo: "ACCION", vocalImperfectivo: v }).find((g) => g.id === "invitacion")?.formas[0]!.forma
    expect(inv("Yahy", "i")).toBe("Yaayiik")
    expect(inv("Uh", "a")).toBe("Uhaak")
    expect(inv("Isa", "a")).toBe("Isaak")
    expect(inv("Piiy", "a")).toBe("Piiyaak")
  })
  it("sin clase o sin vocal no inventa", () => {
    expect(conjugar({ forma: "Yat", claseVerbo: null, vocalImperfectivo: null })).toEqual([])
    const ids = conjugar({ forma: "Mem", claseVerbo: "ACCION", vocalImperfectivo: null }).map((g) => g.id)
    expect(ids).not.toContain("presente")
    expect(ids).not.toContain("invitacion")
  })
})
