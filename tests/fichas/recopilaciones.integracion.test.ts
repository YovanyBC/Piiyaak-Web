import "../fase-a/test-db"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { testDb, disconnectTestDb } from "../fase-a/test-db"
import { MIGRACION_ENTRADA_RECOPILADA } from "@/lib/fichas/migracion-entrada-recopilada"
import { MIGRACION_FICHAS_PROPUESTAS } from "@/lib/fichas/migracion-fichas-propuestas"
import { asegurarFuentes } from "@/lib/fichas/fuentes"
import { aprobarPropuesta, guardarFilas, listarRecopilacion } from "@/lib/fichas/recopilaciones"

/** Las palabras por revisar no son fichas: nada de ellas sale al público. */
const db = testDb()
const ID = "itoculta-w"
const limpiar = async () => {
  const mias = await db.dictionaryWord.findMany({ where: { spanish: { startsWith: "Itoculta" } }, select: { id: true } })
  const ids = mias.map((w) => w.id)
  await db.version.deleteMany({ where: { elementoId: { in: ids } } })
  await db.ficha.deleteMany({ where: { id: { in: ids } } })
  await db.auditLog.deleteMany({ where: { wordId: { in: ids } } })
  await db.dictionaryWord.deleteMany({ where: { id: { in: ids } } })
  await db.user.deleteMany({ where: { id: "itoculta-u" } })
  await db.entradaRecopilada.deleteMany({ where: { numero: { gte: 900001 } } })
  await db.ficha.deleteMany({ where: { id: ID } })
}
beforeAll(async () => {
  for (const s of [...MIGRACION_ENTRADA_RECOPILADA.sentencias, ...MIGRACION_FICHAS_PROPUESTAS.sentencias]) await db.$executeRawUnsafe(s)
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

  it("aprobar una propuesta crea una sola ficha de Wila, con lo corregido", async () => {
    await asegurarFuentes(db)
    await db.territorio.upsert({ where: { id: "wila" }, create: { id: "wila", nombre: "Wila", corto: "Wila", publico: true }, update: {} })
    await db.user.create({ data: { id: "itoculta-u", email: "itoculta@prueba.co", name: "Prueba" } })
    const u = { id: "itoculta-u", nombre: "Prueba" }
    const fila = { numero: 900010, forma: "Itgusã", espanol: "Itoculta caer", categoria: "verbo", otraForma: "Itgusay", fotoUrl: "https://ejemplo.co/d.webp" }
    await guardarFilas(db, "propuestas-wila", [fila])
    const e = (await db.entradaRecopilada.findFirst({ where: { numero: 900010 } }))!
    expect(e).toMatchObject({ categoria: "verbo", otraForma: "Itgusay", fichaId: null })
    await db.entradaRecopilada.update({ where: { id: e.id }, data: { forma: "Itgusẽ", revisadaPor: u.id } })
    // Volver a cargar la lista no pisa lo que ya se corrigió.
    await guardarFilas(db, "propuestas-wila", [fila])
    const r = await aprobarPropuesta(db, e.id, u)
    const esc = await db.escritura.findMany({ where: { fichaId: r.fichaId } })
    expect(esc.map((x) => [x.forma, x.territorioId])).toEqual([["Itgusẽ", "wila"]])
    expect((await db.dictionaryWord.findUnique({ where: { id: r.fichaId } }))?.illustrationUrl).toBe("https://ejemplo.co/d.webp")
    expect(await aprobarPropuesta(db, e.id, u)).toEqual({ fichaId: r.fichaId, creada: false })
    // La misma palabra, otra vez: no se repite.
    await guardarFilas(db, "propuestas-wila", [{ ...fila, numero: 900011, forma: "Itgusẽ" }])
    const otra = (await db.entradaRecopilada.findFirst({ where: { numero: 900011 } }))!
    await expect(aprobarPropuesta(db, otra.id, u)).rejects.toThrow("ya tiene ficha")
  })
})
