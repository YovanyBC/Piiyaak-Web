import { describe, expect, it } from "vitest"
import { buscarCartilla } from "./buscar"
import { CARTILLAS } from "./datos"
import { destinoDeUnion, normalizaCodigo, palabraDeCodigo } from "@/lib/fichas/enlace-codigo"

describe("enlaces de las cartillas", () => {
  it("abre una página, una unidad o la cartilla entera", () => {
    const p = buscarCartilla("C1-U01-P10")
    expect(p?.tipo === "unidad" && p.codigos).toEqual(["C-00030", "C-00331", "C-00343", "C-00126"])
    const u = buscarCartilla("c1-u01")
    expect(u?.tipo === "unidad" && u.codigos.length).toBe(9)
    const c0 = buscarCartilla("C0-P12")
    expect(c0?.tipo === "unidad" && c0.codigos.length).toBe(6)
    expect(buscarCartilla("C5")?.tipo).toBe("cartilla")
  })
  it("una página sin palabras muestra la unidad, y un código raro no abre nada", () => {
    const p = buscarCartilla("C1-U07-P36")
    expect(p?.tipo === "unidad" && p.pagina).toBe(null)
    expect(buscarCartilla("C9-U01")).toBe(null)
    expect(buscarCartilla("hola")).toBe(null)
  })
  it("todos los códigos tienen forma de código", () => {
    for (const c of CARTILLAS.flatMap((x) => x.unidades.flatMap((u) => Object.values(u.paginas).flat()))) expect(normalizaCodigo(c)).toBe(c)
  })
  it("sigue la ficha unida hasta la que quedó publicada", async () => {
    expect(normalizaCodigo("c-334")).toBe("C-00334")
    expect(destinoDeUnion("Nota. Unida con «Vaca · Klaa».")).toEqual({ spanish: "Vaca", nasaYuwe: "Klaa" })
    const db = {
      ficha: { findUnique: async () => ({ id: "vieja" }) },
      dictionaryWord: {
        findUnique: async ({ where }: { where: { id: string } }) =>
          where.id === "vieja" ? { status: "ARCHIVED", culturalContext: "Unida con «Vaca · Klaa»." } : { status: "PUBLISHED", culturalContext: null },
        findFirst: async () => ({ id: "nueva" }),
      },
    }
    expect(await palabraDeCodigo(db as never, "C-00119")).toBe("nueva")
  })
})
