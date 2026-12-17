import { describe, it, expect } from "vitest"
import { resultadoVotacion, votosVigentes, type Voto } from "./votacion"

const v = (userId: string, decision: Voto["decision"], versionSugerencia = 1, min = 0): Voto => ({
  userId,
  decision,
  versionSugerencia,
  creadoEn: new Date(2026, 11, 17, 10, min),
})

describe("resultadoVotacion (75 % de los votos emitidos, mínimo 3)", () => {
  it("3 de 3 a favor: aprobada", () => {
    expect(resultadoVotacion([v("a", "APROBAR"), v("b", "APROBAR"), v("c", "APROBAR")]).aprobada).toBe(true)
  })
  it("3 de 4 a favor (75 %): aprobada", () => {
    const r = resultadoVotacion([v("a", "APROBAR"), v("b", "APROBAR"), v("c", "APROBAR"), v("d", "RECHAZAR")])
    expect(r).toMatchObject({ aFavor: 3, emitidos: 4, porcentajeAFavor: 75, aprobada: true })
  })
  it("2 de 3 a favor (66,7 %): no alcanza", () => {
    const r = resultadoVotacion([v("a", "APROBAR"), v("b", "APROBAR"), v("c", "PEDIR_CAMBIOS")])
    expect(r).toMatchObject({ porcentajeAFavor: 66.7, aprobada: false })
  })
  it("2 de 2 a favor: 100 % pero falta el mínimo de votos", () => {
    const r = resultadoVotacion([v("a", "APROBAR"), v("b", "APROBAR")])
    expect(r).toMatchObject({ aprobada: false, faltanVotos: 1 })
  })
  it("4 de 5 a favor (80 %) en un taller: aprobada", () => {
    const votos = ["a", "b", "c", "d"].map((u) => v(u, "APROBAR"))
    expect(resultadoVotacion([...votos, v("e", "RECHAZAR")]).aprobada).toBe(true)
  })
  it("la regla es configurable por territorio", () => {
    const r = resultadoVotacion([v("a", "APROBAR"), v("b", "APROBAR")], { porcentaje: 75, minimo: 2 })
    expect(r.aprobada).toBe(true)
  })
})

describe("votosVigentes", () => {
  it("cuenta el último voto de cada persona, solo de la versión vigente y sin el autor", () => {
    const votos = [
      v("a", "RECHAZAR", 2, 1),
      v("a", "APROBAR", 2, 5), // cambió su voto
      v("b", "APROBAR", 1, 2), // votó una versión anterior: no cuenta
      v("autor", "APROBAR", 2, 3), // el autor no vota sobre lo suyo
      v("c", "PEDIR_CAMBIOS", 2, 4),
    ]
    const vig = votosVigentes(votos, 2, "autor")
    expect(vig.map((x) => [x.userId, x.decision]).sort()).toEqual([
      ["a", "APROBAR"],
      ["c", "PEDIR_CAMBIOS"],
    ])
  })
})
