import "../fase-a/test-db"
import { describe, it, expect, beforeAll, afterAll } from "vitest"
import { testDb, disconnectTestDb } from "../fase-a/test-db"
import { sincronizarPalabra } from "@/lib/fichas/sincronizar"
import { fichaPublica } from "@/lib/fichas/ficha-publica"

/** Puente panel → fichas contra MariaDB. */
const P = "itsync"
const db = testDb()
const W = `${P}-w1`

async function limpiar() {
  await db.version.deleteMany({ where: { elementoId: W } })
  await db.ficha.deleteMany({ where: { id: W } })
  await db.dictionaryWord.deleteMany({ where: { id: W } })
}

beforeAll(async () => {
  await limpiar()
  if (!(await db.territorio.findUnique({ where: { id: "wila" } })))
    await db.territorio.create({ data: { id: "wila", nombre: "Wila", corto: "Wila", publico: true } })
})
afterAll(async () => {
  await limpiar()
  await disconnectTestDb()
})

describe("sincronizar el panel con las fichas", () => {
  it("crea la ficha de una palabra nueva del panel y luego sigue sus cambios", async () => {
    await db.dictionaryWord.create({ data: { id: W, spanish: "Hola", nasaYuwe: "Ewçxa", status: "PUBLISHED" } })
    expect(await sincronizarPalabra(db, W, false)).toMatchObject({ accion: "CREADA" })
    expect(await db.ficha.findUnique({ where: { id: W } })).toBeNull() // revisar no cambia nada

    await sincronizarPalabra(db, W)
    let pub = await fichaPublica(db, W)
    expect(pub?.escrituras[0]).toMatchObject({ forma: "Ewçxa", territorioId: "wila", principal: true })
    expect(await sincronizarPalabra(db, W)).toBeNull() // ya está al día

    await db.dictionaryWord.update({ where: { id: W }, data: { spanish: "Hola, saludo", culturalContext: "Se dice al llegar a una casa." } })
    const r = await sincronizarPalabra(db, W)
    expect(r?.cambios).toEqual(expect.arrayContaining(["español: Hola → Hola, saludo", "nota cultural"]))
    const g = await db.glosa.findFirst({ where: { fichaId: W, principal: true } })
    expect(g).toMatchObject({ texto: "Hola, saludo", textoBusqueda: "hola, saludo" })

    await db.dictionaryWord.update({ where: { id: W }, data: { status: "ARCHIVED" } })
    expect((await sincronizarPalabra(db, W))?.accion).toBe("RETIRADA")
    expect(await fichaPublica(db, W)).toBeNull()
    await db.dictionaryWord.update({ where: { id: W }, data: { status: "PUBLISHED" } })
    expect((await sincronizarPalabra(db, W))?.accion).toBe("REACTIVADA")
    pub = await fichaPublica(db, W)
    expect(pub?.escrituras[0]?.forma).toBe("Ewçxa")
  })
})
