import "../fase-a/test-db"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { testDb, disconnectTestDb } from "../fase-a/test-db"
import { editarEscritura } from "@/lib/fichas/editar-escrituras"
import { MIGRACION_PERFIL_VERBAL } from "@/lib/fichas/migracion-perfil-verbal"
import { conjugacionesDeFicha } from "@/lib/gramatica/datos"
import { perfilDe } from "@/lib/gramatica/verbos-datos"
import { guardarPerfil, guardarVerbos, revisarVerbos } from "@/lib/gramatica/verbos-territorio"

/** Importar un verbo cuya forma principal es la de Toribío: se agrega la de Kwẽe Zi'j y se conjuga sola. */
const db = testDb()
const ID = "it-vt-piiyya"
const AG = "it-vt-piiynas"
const U = "it-vt-user"
const ES = "ItVt Aprender"
const datos = { clase: "ACCION" as const, vocal: "a" }

async function limpiar() {
  for (const t of ["wila", "toribio"]) await db.perfilVerbal.deleteMany({ where: { territorioId: t } })
  await db.ficha.deleteMany({ where: { id: { in: [ID, AG] } } })
  await db.auditLog.deleteMany({ where: { OR: [{ wordId: { in: [ID, AG] } }, { userId: U }] } })
  await db.dictionaryWord.deleteMany({ where: { id: { in: [ID, AG] } } })
  await db.user.deleteMany({ where: { id: U } })
}

describe("verbos por territorio", () => {
  beforeAll(async () => {
    await limpiar()
    await db.user.create({ data: { id: U, email: `${U}@test.local`, name: U } })
    for (const [id, nombre] of [["wila", "Kwẽe Zi'j"], ["toribio", "Vxuu Beh"]] as const)
      await db.territorio.upsert({ where: { id }, update: {}, create: { id, nombre, corto: nombre, publico: true } })
    for (const [id, es, forma, t] of [[ID, ES, "Piiyya", "toribio"], [AG, "ItVt Estudiante", "Piiynas", "wila"]] as const) {
      await db.dictionaryWord.create({ data: { id, spanish: es, nasaYuwe: forma, status: "PUBLISHED" } })
      await db.ficha.create({ data: { id, codigo: `C-${id}`, slug: id, estado: "SEGUN_FUENTE" } })
      await db.glosa.create({ data: { fichaId: id, texto: es, textoBusqueda: es.toLowerCase(), principal: true, estado: "SEGUN_FUENTE" } })
      await db.escritura.create({ data: { codigo: `F-${id}`, fichaId: id, forma, formaBusqueda: forma.toLowerCase(), territorioId: t, estado: "SEGUN_FUENTE", principal: true } })
    }
  })
  afterAll(async () => {
    await limpiar()
    await disconnectTestDb()
  })

  it("la migración es idempotente", async () => {
    for (const s of MIGRACION_PERFIL_VERBAL.sentencias) await db.$executeRawUnsafe(s)
  })

  it("no agrega la escritura sin permiso; con permiso sí, y conserva la de Toribío", async () => {
    const [f] = await revisarVerbos(db, "wila", [{ espanol: ES, raiz: "Piiy", datos }])
    expect(f).toMatchObject({ situacion: "falta-territorio", candidatas: [{ fichaId: ID }] })
    const fila = { espanol: ES, raiz: "Piiy", datos, fichaId: ID }
    const no = await guardarVerbos(db, "wila", [fila], { id: U, nombre: U })
    expect(no).toMatchObject({ guardados: 0, saltados: [{ motivo: expect.stringContaining("no tiene esa forma") }] })
    const si = await guardarVerbos(db, "wila", [{ ...fila, agregarForma: true }], { id: U, nombre: U })
    expect(si).toMatchObject({ guardados: 1, saltados: [] })
    const esc = await db.escritura.findMany({ where: { fichaId: ID, eliminadoEn: null }, select: { forma: true, territorioId: true, principal: true } })
    expect(esc).toEqual(expect.arrayContaining([{ forma: "Piiyya", territorioId: "toribio", principal: false }, { forma: "Piiy", territorioId: "wila", principal: true }]))
    expect((await revisarVerbos(db, "wila", [{ espanol: ES, raiz: "Piiy", datos }]))[0]).toMatchObject({ situacion: "lista", igualQueAntes: true })
  })

  it("la ficha se conjuga sola y se enlaza con «el que lo hace»", async () => {
    const c = await conjugacionesDeFicha(db, ID)
    expect(c.grupos.find((g) => g.id === "invitacion")?.formas[0]?.forma).toBe("Piiyaak")
    expect(c.agente).toMatchObject({ id: AG, forma: "Piiynas" })
    expect(c.piezas["vocal||a"]?.nombre).toMatch(/vocal propia/)
    expect((await conjugacionesDeFicha(db, AG)).vieneDe).toMatchObject({ id: ID, forma: "Piiy" })
  })

  it("publicar una forma que quedó en borrador la hace visible, y solo una vez", async () => {
    const e = await db.escritura.findFirstOrThrow({ where: { fichaId: AG } })
    await db.escritura.update({ where: { id: e.id }, data: { estado: "BORRADOR" } })
    await db.ficha.update({ where: { id: AG }, data: { estado: "BORRADOR" } })
    await editarEscritura(db, e.id, { publicar: true }, U, U)
    expect(await db.escritura.findUnique({ where: { id: e.id }, select: { estado: true } })).toEqual({ estado: "SEGUN_FUENTE" })
    expect(await db.ficha.findUnique({ where: { id: AG }, select: { estado: true } })).toEqual({ estado: "SEGUN_FUENTE" })
    await expect(editarEscritura(db, e.id, { publicar: true }, U, U)).rejects.toThrow(/borrador/)
  })

  it("una plantilla no se publica; al ponerla en uso, sí", async () => {
    await guardarVerbos(db, "toribio", [{ espanol: ES, raiz: "Piiyya", datos: { ...datos, raiz: "Piiy" }, fichaId: ID }], { id: U, nombre: U })
    expect((await conjugacionesDeFicha(db, ID, "toribio")).territorioId).toBe("wila")
    await guardarPerfil(db, "toribio", { estado: "EN_USO", heredaDe: "wila", cambios: { agente: "sa" } }, U)
    expect(await perfilDe(db, "toribio")).toMatchObject({ estado: "EN_USO", propios: ["agente"] })
    const c = await conjugacionesDeFicha(db, ID, "toribio")
    expect(c.territorioId).toBe("toribio")
    expect(c.grupos.find((g) => g.id === "agente")?.formas[0]?.forma).toBe("Piiysa")
  })
})
