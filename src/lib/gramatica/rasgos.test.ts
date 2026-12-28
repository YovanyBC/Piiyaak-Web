import { describe, expect, it } from "vitest"
import formas from "../../../prisma/data/gramatica/formas_confirmadas_wila.json"
import { coincideConMotor, describirRasgos, propuestaMotor } from "./rasgos"
import { construirMorfemasBase } from "./morfemas-base"

describe("motor de gramática (Kwẽe Zi'j)", () => {
  it("reproduce las 64 formas confirmadas por el equipo", () => {
    const fallan = (formas as { forma: string; rasgos: Record<string, unknown> }[]).filter((f) => !coincideConMotor(f.forma, propuestaMotor(f.rasgos)))
    expect(fallan.map((f) => f.forma)).toEqual([])
  })
  it("si un hablante dice otra cosa, se marca como no coincidente", () => {
    expect(coincideConMotor("Dehk", "Dehk")).toBe(true)
    expect(coincideConMotor("Dehku", "Dehk")).toBe(false)
    expect(coincideConMotor("Dehk", null)).toBeNull()
  })
  it("describe los rasgos en palabras", () => {
    expect(describirRasgos({ persona: "1s", dist: "D2" })).toBe("yo · pasado: hace un tiempo")
    expect(describirRasgos({ persona: "3s", vol: "VOL" })).toContain("quiere")
  })
  it("sin raíz no hay propuesta", () => {
    expect(propuestaMotor({ persona: "1s" })).toBeNull()
  })
})

describe("sufijos y prefijos iniciales", () => {
  it("tiene la estructura general y lo de Kwẽe Zi'j, con grupo y significado", () => {
    const m = construirMorfemasBase()
    expect(m.length).toBeGreaterThan(40)
    expect(m.every((x) => x.forma && x.grupo && x.significado)).toBe(true)
    expect(m.some((x) => x.territorioId === "wila" && x.forma === "ku'")).toBe(true)
    expect(new Set(m.map((x) => x.orden)).size).toBe(m.length)
  })
})
