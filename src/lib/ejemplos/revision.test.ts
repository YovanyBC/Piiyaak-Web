import { describe, expect, it, vi } from "vitest"
import { aplicarSugerenciaEjemplo } from "./revision-aplicar"
import { revisionDeEjemplos, sugerirCambioEjemplo, votarEjemplo } from "./revision"

vi.mock("@/lib/fichas/validacion", () => ({ AUTOR_COMUNIDAD: "validacion-comunitaria" }))
vi.mock("./ejemplos", () => ({ editarEjemplo: vi.fn(async () => ({})) }))
vi.mock("@/lib/fichas/sugerencias", () => {
  class ErrorSugerencia extends Error {
    constructor(
      m: string,
      public status = 400
    ) {
      super(m)
    }
  }
  return {
    ErrorSugerencia,
    puedeSugerir: vi.fn(async () => true),
    esRepresentante: vi.fn(async (_db: unknown, userId: string) => userId === "rep"),
    estadoVotacion: vi.fn(async () => ({ aFavor: 1, emitidos: 1, faltanVotos: 2 })),
    votar: vi.fn(async () => ({ aplicada: false })),
  }
})

const ej = { id: "e1", lenta: "Yat a' wula a'", rapida: "Yata' wula'", es: "La casa es grande", estado: "SEGUN_FUENTE", territorioId: "wila", piezas: [{ fichaId: "casa" }] }

function dbFalsa() {
  return {
    ejemplo: { findFirst: vi.fn(async () => ej), findMany: vi.fn(async () => [ej]), update: vi.fn(async () => ({})) },
    sugerencia: {
      findFirst: vi.fn(async () => null),
      findMany: vi.fn(async () => [
        { id: "s1", elementoId: "e1", autorId: "otra", version: 1, contenido: { campo: "validar", valor: {} }, revisiones: [{ userId: "rep", versionSugerencia: 1, decision: "APROBAR", comentario: "bien" }] },
      ]),
      create: vi.fn(async () => ({ id: "s-nueva" })),
    },
  }
}

describe("revisión de ejemplos", () => {
  it("aplicar: valida y, si es un cambio, reemplaza el texto", async () => {
    const tx = { ejemplo: { update: vi.fn(async () => ({})) } }
    await aplicarSugerenciaEjemplo(tx, "e1", { campo: "validar", valor: {} })
    expect(tx.ejemplo.update).toHaveBeenLastCalledWith({ where: { id: "e1" }, data: { estado: "VALIDADO" } })
    await aplicarSugerenciaEjemplo(tx, "e1", { campo: "ejemplo", valor: { lenta: "Yat a' wala a'", rapida: "", es: "Casa grande" } })
    expect(tx.ejemplo.update).toHaveBeenLastCalledWith({ where: { id: "e1" }, data: { estado: "VALIDADO", lenta: "Yat a' wala a'", rapida: null, es: "Casa grande" } })
  })

  it("sugerir: crea la sugerencia, y no acepta una igual a la actual", async () => {
    const db = dbFalsa()
    await expect(sugerirCambioEjemplo(db as never, { ejemploId: "e1", user: { id: "u" } })).rejects.toThrow(/igual/)
    const r = await sugerirCambioEjemplo(db as never, { ejemploId: "e1", user: { id: "u" }, es: "Casa grande" })
    expect(r.id).toBe("s-nueva")
    expect(db.sugerencia.create).toHaveBeenCalled()
  })

  it("votar: solo representantes; el primer voto abre la validación", async () => {
    const db = dbFalsa()
    await expect(votarEjemplo(db as never, { ejemploId: "e1", userId: "u", responsable: "u", decision: "APROBAR" })).rejects.toThrow(/representantes/)
    await votarEjemplo(db as never, { ejemploId: "e1", userId: "rep", responsable: "rep", decision: "APROBAR" })
    expect(db.sugerencia.create).toHaveBeenCalled()
  })

  it("estado para quien mira", async () => {
    const db = dbFalsa()
    const r = await revisionDeEjemplos(db as never, ["e1"], "rep")
    expect(r.get("e1")).toMatchObject({ puedeVotar: true, sugerencias: [{ id: "s1", campo: "validar", miVoto: "APROBAR", comentarios: ["bien"] }] })
    expect((await revisionDeEjemplos(db as never, [], "rep")).size).toBe(0)
  })
})
