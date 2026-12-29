import { describe, expect, it, vi, beforeEach } from "vitest"
import type { PrismaClient } from "@prisma/client"

vi.mock("./sugerencias", () => {
  class ErrorSugerencia extends Error {
    constructor(m: string, public status = 400) {
      super(m)
    }
  }
  return {
    ErrorSugerencia,
    esRepresentante: vi.fn(async () => true),
    estadoVotacion: vi.fn(async () => ({ aFavor: 1, emitidos: 1, faltanVotos: 2, regla: { porcentaje: 75, minimo: 3 } })),
    crearSugerencia: vi.fn(async () => ({ id: "s1" })),
    votar: vi.fn(async () => ({ aprobada: false, aplicada: false })),
  }
})
import { crearSugerencia, esRepresentante, votar } from "./sugerencias"
import { AUTOR_COMUNIDAD, estadoValidacion, votarValidacion } from "./validacion"

const db = (estado = "SEGUN_FUENTE", abierta: { id: string; version: number } | null = null) =>
  ({
    escritura: { findFirst: vi.fn(async () => ({ id: "e1", forma: "Yat", territorioId: "wila", estado })) },
    sugerencia: { findFirst: vi.fn(async () => abierta) },
    revision: { findFirst: vi.fn(async () => ({ decision: "APROBAR" })) },
  }) as unknown as PrismaClient

describe("validación directa de una forma", () => {
  beforeEach(() => vi.clearAllMocks())

  it("un representante puede votar; muestra cómo va", async () => {
    const e = await estadoValidacion(db("SEGUN_FUENTE", { id: "s1", version: 1 }), "e1", "u1")
    expect(e).toMatchObject({ forma: "Yat", puedeVotar: true, emitidos: 1, aFavor: 1, faltanVotos: 2, miVoto: "APROBAR" })
  })
  it("si ya está validada, no se vota", async () => {
    const e = await estadoValidacion(db("VALIDADO"), "e1", "u1")
    expect(e.puedeVotar).toBe(false)
    await expect(votarValidacion(db("VALIDADO"), { escrituraId: "e1", userId: "u1", responsable: "x", decision: "APROBAR" })).rejects.toThrow(/validada/)
  })
  it("el primer voto abre la validación a nombre de la comunidad", async () => {
    await votarValidacion(db(), { escrituraId: "e1", userId: "u1", responsable: "x", decision: "APROBAR" })
    expect(crearSugerencia).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ tipo: "CAMBIAR", elementoId: "e1", valor: "Yat" }), AUTOR_COMUNIDAD)
    expect(votar).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ sugerenciaId: "s1", decision: "APROBAR" }))
  })
  it("solo representantes del territorio", async () => {
    vi.mocked(esRepresentante).mockResolvedValueOnce(false)
    await expect(votarValidacion(db(), { escrituraId: "e1", userId: "u2", responsable: "x", decision: "APROBAR" })).rejects.toThrow(/representantes/)
  })
})
