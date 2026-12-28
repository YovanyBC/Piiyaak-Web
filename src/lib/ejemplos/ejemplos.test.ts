import { describe, expect, it, vi } from "vitest"
import type { PrismaClient } from "@prisma/client"
import { asegurarFicha, enlazarPiezas, tokenizar, validarEntrada } from "./ejemplos"

const dbCon = (filas: { id: string; fichaId: string; forma: string; formaBusqueda?: string; territorioId: string | null }[]) =>
  ({
    escritura: {
      findMany: vi.fn(async ({ where }: { where: { fichaId?: string } }) =>
        where.fichaId ? filas.filter((f) => f.fichaId === where.fichaId).map((f) => ({ id: f.id, formaBusqueda: f.formaBusqueda ?? f.forma.toLowerCase() })) : filas
      ),
    },
  }) as unknown as PrismaClient

describe("tokenizar", () => {
  it("quita la puntuación y deja el apóstrofo", () => {
    expect(tokenizar("¿Ma'w pe't?")).toEqual(["Ma'w", "pe't"])
    expect(tokenizar("Ay  UdeAt.")).toEqual(["Ay", "UdeAt"])
  })
  it("unifica apóstrofos del teclado", () => {
    expect(tokenizar("sa´t")).toEqual(["sa't"])
  })
})

describe("enlazarPiezas", () => {
  it("enlaza sin importar mayúsculas y prefiere el territorio del ejemplo", async () => {
    const db = dbCon([
      { id: "e1", fichaId: "yat", forma: "Yat", territorioId: "wila" },
      { id: "e2", fichaId: "otra", forma: "Yat", territorioId: "toribio" },
    ])
    const r = await enlazarPiezas(db, ["yat"], "wila")
    expect(r[0]).toEqual({ texto: "yat", fichaId: "yat", escrituraId: "e1" })
  })
  it("deja sin enlazar los homónimos (Uy = ver / encontrar)", async () => {
    const db = dbCon([
      { id: "e1", fichaId: "ver", forma: "Uy", territorioId: "wila" },
      { id: "e2", fichaId: "encontrar", forma: "Uy", territorioId: "wila" },
    ])
    const r = await enlazarPiezas(db, ["uy"], "wila")
    expect(r[0]!.fichaId).toBeNull()
  })
})

describe("asegurarFicha", () => {
  it("enlaza la palabra conjugada más parecida a la ficha de origen", async () => {
    const db = dbCon([{ id: "e9", fichaId: "piiy", forma: "Piiy", formaBusqueda: "piiy", territorioId: "wila" }])
    const r = await asegurarFicha(db, [
      { texto: "Nasa", fichaId: null, escrituraId: null },
      { texto: "piiyaak", fichaId: null, escrituraId: null },
    ], "piiy")
    expect(r[1]!.fichaId).toBe("piiy")
    expect(r[0]!.fichaId).toBeNull()
  })
})

describe("validarEntrada", () => {
  it("pide frase y traducción", () => {
    expect(() => validarEntrada({ lenta: "", es: "x" })).toThrow()
    expect(() => validarEntrada({ lenta: "x", es: "" })).toThrow()
    expect(validarEntrada({ lenta: " Yat ", es: "Casa" }).lenta).toBe("Yat")
  })
})
