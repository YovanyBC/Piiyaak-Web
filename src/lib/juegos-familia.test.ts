import { describe, expect, it } from "vitest"
import { colorDeNudo, estrellas, generarRonda, mazoMemoria, nudosDelNivel, palabraDeNudo, PAREJAS_MEMORIA, tarjetasImprimibles } from "./juegos-familia"
import { TERMINOS } from "./parentesco"

const semilla = (s: number) => () => ((s = (s * 9301 + 49297) % 233280) / 233280)
const conocidas = new Set([...TERMINOS.flatMap((t) => [t.mio, t.suyo]), "Pxyaakh", "Pziiy", "Ptaam", "Pzxi'k", "Pnxiis"].filter(Boolean))

describe("¿Cómo lo llamo?", () => {
  for (const nivel of [1, 2, 3, 4, 5]) {
    it(`nivel ${nivel}: 10 preguntas con palabras guardadas, la correcta entre las opciones`, () => {
      const r = generarRonda(nivel, semilla(nivel * 7))
      expect(r).toHaveLength(10)
      for (const q of r) {
        expect(q.opciones).toContain(q.correcta)
        expect(new Set(q.opciones).size).toBe(q.opciones.length)
        expect(q.opciones.length).toBeGreaterThanOrEqual(3)
        q.opciones.forEach((o) => expect(conocidas.has(o)).toBe(true))
        expect(q.explicacion).toContain(q.correcta)
        expect(q.texto).not.toMatch(/ a el /)
      }
    })
  }
  it("en hermanos, el error que enseña es la palabra del otro sexo", () => {
    const r = generarRonda(2, semilla(3), 40)
    const q = r.find((x) => x.texto === "Eres mujer. ¿Cómo llamas a tu hermana?")!
    expect(q.correcta).toBe("Yakthẽ'")
    expect(q.opciones).toContain("Pe'sx")
  })
  it("estrellas", () => {
    expect(estrellas(10, 10)).toBe(3)
    expect(estrellas(7, 10)).toBe(2)
    expect(estrellas(5, 10)).toBe(1)
    expect(estrellas(2, 10)).toBe(0)
  })
})

describe("árbol", () => {
  it("colores según quién habla", () => {
    expect(colorDeNudo("hermano", "hombre")).toBe("mismo")
    expect(colorDeNudo("hermano", "mujer")).toBe("contrario")
    expect(colorDeNudo("papa", "mujer")).toBe("relacion")
    expect(colorDeNudo("yo", "mujer")).toBe("yo")
  })
  it("palabras según quién habla, sin inventar", () => {
    expect(palabraDeNudo("hermana", "hombre")).toBe("Pe'sx")
    expect(palabraDeNudo("hermana", "mujer")).toBe("Yakthẽ'")
    expect(palabraDeNudo("cunadoEH", "mujer")).toBeNull()
    expect(nudosDelNivel(2, "mujer").some((n) => n.id === "cunadoEH")).toBe(false)
    expect(nudosDelNivel(3, "hombre").length).toBeGreaterThan(nudosDelNivel(1, "hombre").length)
  })
})

describe("memoria y tarjetas", () => {
  it("11 parejas mi/su, Penxũw no entra; 6 por ronda", () => {
    expect(PAREJAS_MEMORIA).toHaveLength(11)
    expect(PAREJAS_MEMORIA.some((p) => p.mio === "Penxũw")).toBe(false)
    const m = mazoMemoria(semilla(1))
    expect(m).toHaveLength(12)
  })
  it("tarjetas imprimibles sin vacíos", () => {
    expect(tarjetasImprimibles().every((t) => t.palabra && t.es)).toBe(true)
  })
})
