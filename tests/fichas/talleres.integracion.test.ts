import "../fase-a/test-db"
import { describe, it, expect, beforeAll, afterAll } from "vitest"
import { testDb, disconnectTestDb } from "../fase-a/test-db"
import { votar } from "@/lib/fichas/sugerencias"
import { agregarAsistente, crearTaller, detalleTaller, guardarFicha } from "@/lib/fichas/talleres"

/** Talleres contra MariaDB: agenda, asistentes, resultados y votos del taller. */
const P = "ittaller"
const db = testDb()
const T = `${P}-terr`
const U = [0, 1, 2, 3, 4].map((i) => `${P}-u${i}`) // u0 sin rol; u1..u3 representantes; u4 editor
const W = [`${P}-w1`, `${P}-w2`]

async function limpiar() {
  const talleres = await db.taller.findMany({ where: { territorioId: T }, select: { id: true } })
  await db.revision.deleteMany({ where: { tallerId: { in: talleres.map((t) => t.id) } } })
  await db.taller.deleteMany({ where: { territorioId: T } })
  await db.persona.deleteMany({ where: { territorioId: T } })
  const sugs = await db.sugerencia.findMany({ where: { fichaId: { in: W } }, select: { id: true } })
  await db.version.deleteMany({ where: { OR: [{ elementoId: { in: W } }, { sugerenciaId: { in: sugs.map((s) => s.id) } }] } })
  await db.sugerencia.deleteMany({ where: { fichaId: { in: W } } })
  await db.ficha.deleteMany({ where: { id: { in: W } } })
  await db.auditLog.deleteMany({ where: { wordId: { in: W } } })
  await db.dictionaryWord.deleteMany({ where: { id: { in: W } } })
  await db.miembroTerritorio.deleteMany({ where: { territorioId: T } })
  await db.territorio.deleteMany({ where: { id: T } })
  await db.user.deleteMany({ where: { id: { in: U } } })
}

beforeAll(async () => {
  await limpiar()
  await db.territorio.create({ data: { id: T, nombre: "Territorio taller", corto: "Taller", publico: true } })
  for (const id of U) await db.user.create({ data: { id, email: `${id}@test.local`, name: id, role: id.endsWith("u4") ? "editor" : "user" } })
  for (const id of U.slice(1, 4)) await db.miembroTerritorio.create({ data: { userId: id, territorioId: T, rol: "REPRESENTANTE" } })
  for (const [i, id] of W.entries()) {
    await db.dictionaryWord.create({ data: { id, spanish: `ItTaller ${i}`, nasaYuwe: `Kiwe${i}`, status: "PUBLISHED" } })
    await db.ficha.create({ data: { id, codigo: `C-${id}`, slug: id, estado: "SEGUN_FUENTE" } })
    await db.escritura.create({
      data: { id: `${id}-e`, codigo: `F-${id}`, fichaId: id, forma: `Kiwe${i}`, formaBusqueda: `kiwe${i}`, territorioId: T, estado: "SEGUN_FUENTE", principal: true },
    })
  }
})

afterAll(async () => {
  await limpiar()
  await disconnectTestDb()
})

describe("talleres contra MariaDB", () => {
  it("solo representantes o el equipo organizan; el consenso pasa a votación y se aplica con los votos del taller", async () => {
    await expect(crearTaller(db, { id: U[0]!, role: "user" }, { territorioId: T, fecha: "2026-12-28" })).rejects.toThrow(/representantes/)

    const rep = { id: U[1]!, role: "user" }
    const t = await crearTaller(db, rep, { territorioId: T, fecha: "2026-12-28", lugar: "Casa del cabildo", fichaIds: W })
    await agregarAsistente(db, rep, t.id, { nombre: "Mayora de prueba", papel: "hablante mayor" })
    await agregarAsistente(db, { id: U[4]!, role: "editor" }, t.id, { nombre: "Dinamizador de prueba", papel: "dinamizador" })

    // Sin consenso exige motivo.
    await expect(guardarFicha(db, rep, t.id, W[1]!, { resultado: "SIN_CONSENSO" })).rejects.toThrow(/por qué/)
    await guardarFicha(db, rep, t.id, W[1]!, { resultado: "APLAZADA", motivo: "Se resuelve al discutir otra palabra", retomarConFichaId: W[0]! })

    // Consenso: crea la sugerencia (una sola vez).
    await expect(guardarFicha(db, rep, t.id, W[0]!, { resultado: "CONSENSO" })).rejects.toThrow(/escritura acordada/)
    const r1 = await guardarFicha(db, rep, t.id, W[0]!, { notasHistoria: "Lo contó la mayora", escrituraPropuesta: "Kiwẽ0", resultado: "CONSENSO" })
    const r2 = await guardarFicha(db, rep, t.id, W[0]!, { preguntasAbiertas: "¿Y en Toribío?" })
    expect(r1.sugerenciaId).toBeTruthy()
    expect(r2.sugerenciaId).toBe(r1.sugerenciaId)

    // El organizador (u1) es el autor: confirman los otros representantes.
    await expect(votar(db, { sugerenciaId: r1.sugerenciaId!, userId: U[1]!, responsable: "u1", decision: "APROBAR", tallerId: t.id })).rejects.toThrow(/propia/)
    await votar(db, { sugerenciaId: r1.sugerenciaId!, userId: U[2]!, responsable: "u2", decision: "APROBAR", tallerId: t.id })
    const v = await votar(db, { sugerenciaId: r1.sugerenciaId!, userId: U[3]!, responsable: "u3", decision: "APROBAR", tallerId: t.id })
    // Solo hay dos votantes posibles (el autor no vota) y el mínimo es 3: no se aplica todavía.
    expect(v).toMatchObject({ emitidos: 2, aplicada: false })
    await db.territorio.update({ where: { id: T }, data: { minimoVotos: 2 } })
    const v2 = await votar(db, { sugerenciaId: r1.sugerenciaId!, userId: U[3]!, responsable: "u3", decision: "APROBAR", tallerId: t.id })
    expect(v2.aplicada).toBe(true)
    expect((await db.dictionaryWord.findUnique({ where: { id: W[0]! } }))!.nasaYuwe).toBe("Kiwẽ0")

    const d = await detalleTaller(db, rep, t.id)
    expect(d?.asistentes.map((a) => a.papel).sort()).toEqual(["dinamizador", "hablante mayor"])
    expect(d?.agenda.map((a) => a.resultado)).toEqual(["CONSENSO", "APLAZADA"])
    expect(d?.agenda[0]).toMatchObject({ sugerenciaEstado: "APROBADA", notasHistoria: "Lo contó la mayora", preguntasAbiertas: "¿Y en Toribío?" })
    expect(await db.revision.count({ where: { tallerId: t.id } })).toBe(2)
  })
})
