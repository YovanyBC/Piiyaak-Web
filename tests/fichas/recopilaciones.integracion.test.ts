import "../fase-a/test-db"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { testDb, disconnectTestDb } from "../fase-a/test-db"
import { MIGRACION_ENTRADA_RECOPILADA } from "@/lib/fichas/migracion-entrada-recopilada"
import { guardarFilas, listarRecopilacion } from "@/lib/fichas/recopilaciones"

/** Las palabras por revisar no son fichas: nada de ellas sale al público. */
const db = testDb()
const ID = "itoculta-w"
const limpiar = async () => {
  await db.entradaRecopilada.deleteMany({ where: { numero: { gte: 900001 } } })
  await db.ficha.deleteMany({ where: { id: ID } })
}
beforeAll(async () => {
  for (const s of MIGRACION_ENTRADA_RECOPILADA.sentencias) await db.$executeRawUnsafe(s)
  await limpiar()
  await db.ficha.create({ data: { id: ID, codigo: `C-${ID}`, slug: ID, estado: "SEGUN_FUENTE" } })
  await db.glosa.create({ data: { fichaId: ID, texto: "Itoculta perro", textoBusqueda: "itoculta perro", principal: true, estado: "SEGUN_FUENTE" } })
  await db.escritura.create({ data: { codigo: `F-${ID}`, fichaId: ID, forma: "Itocã", formaBusqueda: "itoca", estado: "SEGUN_FUENTE", principal: true } })
})
afterAll(async () => {
  await limpiar()
  await disconnectTestDb()
})

describe("recopilaciones ocultas", () => {
  it("se guardan aparte, se comparan y repetir la carga no borra lo decidido", async () => {
    const antes = await db.escritura.count()
    const filas = [
      { numero: 900001, forma: "Itocä", espanol: "Itoculta perro", audioUrl: "https://kwesxyuwe.com/a.mp3", fotoUrl: "javascript:alert(1)" },
      { numero: 900002, forma: "Itnuevaxx", espanol: "Itoculta otra cosa" },
      { numero: 0, forma: "mala" },
    ]
    expect(await guardarFilas(db, "kwesx-yuwe", filas)).toBe(2)
    await db.entradaRecopilada.updateMany({ where: { numero: 900001 }, data: { decision: "VARIANTE" } })
    await guardarFilas(db, "kwesx-yuwe", filas)
    const l = (await listarRecopilacion(db, "kwesx-yuwe")).filter((e) => e.numero > 900000)
    expect(l.map((e) => e.resultado)).toEqual(["IGUAL", "NUEVA"])
    expect(l[0]).toMatchObject({ decision: "VARIANTE", fotoUrl: null, audioUrl: "https://kwesxyuwe.com/a.mp3" })
    expect(await db.escritura.count()).toBe(antes)
    expect(await guardarFilas(db, "otra", filas)).toBeNull()
  })
})
