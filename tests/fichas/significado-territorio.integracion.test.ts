import "../fase-a/test-db"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { testDb, disconnectTestDb } from "../fase-a/test-db"
import { agregarEscritura, editarEscritura } from "@/lib/fichas/editar-escrituras"
import { fichaPublica } from "@/lib/fichas/ficha-publica"
import { aplicarTerritorio } from "@/lib/fichas/territorio-formas"

/** La misma ficha puede querer decir otra cosa en un territorio (Sẽh / Sëhnxa). */
const db = testDb()
const ID = "it-sig-seh"
const OTRO = "it-sig-terr"
const PAL = { id: ID, spanish: "ItSig bajar desde el norte", nasaYuwe: "Sẽh" }

async function limpiar() {
  await db.ficha.deleteMany({ where: { id: ID } })
  await db.auditLog.deleteMany({ where: { wordId: ID } })
  await db.dictionaryWord.deleteMany({ where: { id: ID } })
  await db.territorio.deleteMany({ where: { id: OTRO } })
}

describe("significado por territorio", () => {
  let idOtra = ""
  beforeAll(async () => {
    await limpiar()
    await db.territorio.upsert({ where: { id: "wila" }, update: {}, create: { id: "wila", nombre: "Kwẽe Zi'j", corto: "Kwẽe Zi'j", publico: true } })
    await db.territorio.create({ data: { id: OTRO, nombre: "Otro", corto: "Otro", publico: true } })
    await db.dictionaryWord.create({ data: { ...PAL, status: "PUBLISHED" } })
    await db.ficha.create({ data: { id: ID, codigo: `C-${ID}`, slug: ID, estado: "SEGUN_FUENTE" } })
    await db.glosa.create({ data: { fichaId: ID, texto: PAL.spanish, textoBusqueda: PAL.spanish.toLowerCase(), principal: true, estado: "SEGUN_FUENTE" } })
    await db.escritura.create({ data: { codigo: `F-${ID}`, fichaId: ID, forma: "Sẽh", formaBusqueda: "seh", territorioId: "wila", estado: "SEGUN_FUENTE", principal: true } })
    idOtra = (await agregarEscritura(db, ID, { forma: "Sëhnxa", territorioId: OTRO, significado: "Bajar en diagonal" }, "prueba")).id
  })
  afterAll(async () => {
    await limpiar()
    await disconnectTestDb()
  })

  it("cada territorio ve su español; sin elección, el de la ficha", async () => {
    expect((await aplicarTerritorio(db, [PAL], OTRO))[0]).toMatchObject({ nasaYuwe: "Sëhnxa", spanish: "Bajar en diagonal" })
    expect((await aplicarTerritorio(db, [PAL], null))[0]).toMatchObject({ nasaYuwe: "Sẽh", spanish: PAL.spanish })
    const f = await fichaPublica(db, ID)
    expect(f!.escrituras.map((e) => [e.forma, e.significado])).toEqual([["Sẽh", null], ["Sëhnxa", "Bajar en diagonal"]])
  })
  it("al borrarlo vuelve a valer el de la ficha, y editar otra cosa no lo toca", async () => {
    await editarEscritura(db, idOtra, { referencia: "p. 3" }, "prueba", "u")
    expect((await aplicarTerritorio(db, [PAL], OTRO))[0]!.spanish).toBe("Bajar en diagonal")
    await editarEscritura(db, idOtra, { significado: "" }, "prueba", "u")
    expect((await aplicarTerritorio(db, [PAL], OTRO))[0]!.spanish).toBe(PAL.spanish)
  })
})
