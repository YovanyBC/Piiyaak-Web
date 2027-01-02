import "../fase-a/test-db"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { testDb, disconnectTestDb } from "../fase-a/test-db"
import { MIGRACION_ENCUENTROS } from "@/lib/fichas/migracion-encuentros"
import { ajustarEncuentro, encuentroParaParticipar, encuentrosAbiertos, guardarAporte, respuestas, siguienteEncuentro } from "@/lib/fichas/encuentros"
import { crearTaller } from "@/lib/fichas/talleres"

/** Encuentros contra MariaDB: responder no cambia las fichas y lo pendiente pasa al siguiente. */
const P = "itencuentro"
const db = testDb()
const T = `${P}-terr`
const U = [`${P}-a`, `${P}-b`, `${P}-ed`]
const W = [`${P}-w1`, `${P}-w2`, `${P}-w3`]
const ed = { id: U[2]!, role: "editor" }
const a = { id: U[0]!, role: "user" }
const b = { id: U[1]!, role: "user" }

async function limpiar() {
  await db.taller.deleteMany({ where: { territorioId: T } })
  await db.ficha.deleteMany({ where: { id: { in: W } } })
  await db.auditLog.deleteMany({ where: { wordId: { in: W } } })
  await db.dictionaryWord.deleteMany({ where: { id: { in: W } } })
  await db.territorio.deleteMany({ where: { id: T } })
  await db.user.deleteMany({ where: { id: { in: U } } })
}
beforeAll(async () => {
  for (const s of MIGRACION_ENCUENTROS.sentencias) await db.$executeRawUnsafe(s)
  await limpiar()
  await db.territorio.create({ data: { id: T, nombre: "Encuentro", corto: "Encuentro", publico: true } })
  for (const id of U) await db.user.create({ data: { id, email: `${id}@test.local`, name: id, role: id === U[2] ? "editor" : "user" } })
  for (const [i, id] of W.entries()) {
    await db.dictionaryWord.create({ data: { id, spanish: `Itencuentro ${i}`, nasaYuwe: `Itenc${i}`, status: "PUBLISHED" } })
    await db.ficha.create({ data: { id, codigo: `C-${id}`, slug: id, estado: "SEGUN_FUENTE" } })
    await db.glosa.create({ data: { fichaId: id, texto: `Itencuentro ${i}`, textoBusqueda: `itencuentro ${i}`, principal: true, estado: "SEGUN_FUENTE" } })
    await db.escritura.create({ data: { codigo: `F-${id}`, fichaId: id, forma: `Itenc${i}`, formaBusqueda: `itenc${i}`, territorioId: T, estado: "SEGUN_FUENTE", principal: true } })
  }
})
afterAll(async () => {
  await limpiar()
  await disconnectTestDb()
})

describe("encuentros contra MariaDB", () => {
  it("se responde solo si está abierto, una vez por persona, y no cambia la ficha", async () => {
    const t = await crearTaller(db, ed, { territorioId: T, fecha: "2027-01-10", fichaIds: W })
    await expect(encuentroParaParticipar(db, a, t.id)).rejects.toThrow(/no está abierto/)
    await expect(guardarAporte(db, a, t.id, W[0]!, { nasa: "BIEN" })).rejects.toThrow(/cerrado/)
    await expect(ajustarEncuentro(db, a, t.id, { abierto: true })).rejects.toThrow(/organiza/)
    await ajustarEncuentro(db, ed, t.id, { abierto: true, titulo: "Primer encuentro" })
    expect((await encuentrosAbiertos(db)).find((x) => x.id === t.id)).toMatchObject({ titulo: "Primer encuentro", fichas: 3 })

    await guardarAporte(db, a, t.id, W[0]!, { nasa: "CAMBIAR", formaSugerida: "Itotra", espanol: "BIEN" })
    await guardarAporte(db, a, t.id, W[0]!, { nasa: "BIEN", espanol: "BIEN", contexto: "Lo contaba mi abuela" })
    await guardarAporte(db, b, t.id, W[0]!, { nasa: "BIEN", espanol: "BIEN" })
    await guardarAporte(db, b, t.id, W[1]!, { nasa: "CAMBIAR", formaSugerida: "Itenç", espanol: "BIEN" })
    await expect(guardarAporte(db, b, t.id, "no-esta", { nasa: "BIEN" })).rejects.toThrow(/no está en este/)
    const v = await encuentroParaParticipar(db, a, t.id)
    expect(v.fichas.map((f) => [f.nasa, f.espanol, f.mio?.nasa ?? null])).toEqual([["Itenc0", "Itencuentro 0", "BIEN"], ["Itenc1", "Itencuentro 1", null], ["Itenc2", "Itencuentro 2", null]])

    await expect(respuestas(db, a, t.id)).rejects.toThrow(/organiza/)
    const r = await respuestas(db, ed, t.id)
    expect(r.participantes).toBe(2)
    expect(r.fichas.map((f) => [f.id, f.estado])).toEqual([[W[1], "CON_COMENTARIOS"], [W[2], "SIN_REVISAR"], [W[0], "ACEPTADA"]])
    expect(r.fichas[2]!.nasaVotos).toEqual({ bien: 2, cambiar: 0 })
    expect((await db.escritura.findFirst({ where: { fichaId: W[1]! } }))!.forma).toBe("Itenc1")

    const s = await siguienteEncuentro(db, ed, t.id, { fecha: "2027-02-10" })
    expect(s.fichas).toBe(2)
    expect((await db.tallerFicha.findMany({ where: { tallerId: s.id } })).map((x) => x.fichaId).sort()).toEqual([W[1], W[2]].sort())
    await expect(siguienteEncuentro(db, ed, t.id, { fecha: "2027-02-10" })).rejects.toThrow(/ya está creado/)
  })
})
