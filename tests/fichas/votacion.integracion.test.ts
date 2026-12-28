import "../fase-a/test-db"
import { describe, it, expect, beforeAll, afterAll } from "vitest"
import { testDb, disconnectTestDb } from "../fase-a/test-db"
import { crearSugerencia, votar, editarSugerencia, ErrorSugerencia, validarNueva } from "@/lib/fichas/sugerencias"
import { listarBandeja, detalleSugerencia } from "@/lib/fichas/bandeja"
import { fichaPublica } from "@/lib/fichas/ficha-publica"

/**
 * Motor de sugerencias y votación contra MariaDB real: nadie publica solo,
 * 75 % de los votos emitidos con mínimo 3, el autor no vota, solo
 * representantes vigentes, y al aprobarse se aplica a lo público.
 */
const P = "itvoto"
const db = testDb()
const T = `${P}-terr`
const U = [0, 1, 2, 3, 4, 5].map((i) => `${P}-u${i}`) // u0 autor; u1..u4 representantes; u5 sin mandato
const W = `${P}-w1`
const W2 = `${P}-w2`

async function limpiar() {
  const words = await db.dictionaryWord.findMany({ where: { OR: [{ id: { startsWith: P } }, { spanish: { startsWith: "ItVoto" } }] }, select: { id: true } })
  const wids = words.map((w) => w.id)
  const sugs = await db.sugerencia.findMany({ where: { autorId: { in: U } }, select: { id: true } })
  await db.version.deleteMany({ where: { OR: [{ elementoId: { in: wids } }, { sugerenciaId: { in: sugs.map((s) => s.id) } }] } })
  await db.sugerencia.deleteMany({ where: { autorId: { in: U } } }) // cascada: revisiones
  await db.ficha.deleteMany({ where: { id: { in: wids } } })
  await db.auditLog.deleteMany({ where: { wordId: { in: wids } } })
  await db.dictionaryWord.deleteMany({ where: { id: { in: wids } } })
  await db.miembroTerritorio.deleteMany({ where: { territorioId: T } })
  await db.territorio.deleteMany({ where: { id: T } })
  await db.user.deleteMany({ where: { id: { in: U } } })
}

async function fichaDePrueba(id: string, spanish: string, nasaYuwe: string) {
  await db.dictionaryWord.create({ data: { id, spanish, nasaYuwe, status: "PUBLISHED" } })
  await db.ficha.create({ data: { id, codigo: `C-${id}`, slug: id, estado: "SEGUN_FUENTE" } })
  await db.glosa.create({ data: { id: `${id}-g`, fichaId: id, texto: spanish, textoBusqueda: spanish.toLowerCase(), principal: true, estado: "SEGUN_FUENTE" } })
  await db.escritura.create({
    data: { id: `${id}-e`, codigo: `F-${id}`, fichaId: id, forma: nasaYuwe, formaBusqueda: nasaYuwe.toLowerCase(), territorioId: T, estado: "SEGUN_FUENTE", principal: true },
  })
}

const version = async () => (await db.$queryRawUnsafe<{ version: number }[]>("SELECT version FROM ContentVersion WHERE id = 1"))[0]?.version ?? 0

beforeAll(async () => {
  await limpiar()
  await db.territorio.create({ data: { id: T, nombre: "Territorio de prueba", corto: "Prueba", publico: true } })
  for (const id of U) await db.user.create({ data: { id, email: `${id}@test.local`, name: id } })
  for (const id of U.slice(1, 5)) await db.miembroTerritorio.create({ data: { userId: id, territorioId: T, rol: "REPRESENTANTE" } })
  // u5 tuvo mandato, pero ya terminó.
  await db.miembroTerritorio.create({ data: { userId: U[5]!, territorioId: T, rol: "REPRESENTANTE", desde: new Date(2020, 0, 1), hasta: new Date(2021, 0, 1) } })
  await fichaDePrueba(W, "ItVoto Caña", "Kuse")
  await fichaDePrueba(W2, "ItVoto Repetida", "Kuse2")
})

afterAll(async () => {
  await limpiar()
  await disconnectTestDb()
})

const espera403 = async (p: Promise<unknown>) => {
  await expect(p).rejects.toBeInstanceOf(ErrorSugerencia)
  await p.catch((e: ErrorSugerencia) => expect(e.status).toBe(403))
}

describe("sugerencias y votación contra MariaDB", () => {
  it("un cambio de escritura se aplica solo con 3 votos y 75 % a favor", async () => {
    const s = await crearSugerencia(db, { tipo: "CAMBIAR", elemento: "ESCRITURA", elementoId: `${W}-e`, campo: "forma", valor: "Kũse" }, U[0]!)
    expect(s.territorioId).toBe(T)

    await espera403(votar(db, { sugerenciaId: s.id, userId: U[0]!, responsable: "autor", decision: "APROBAR" })) // autor
    await espera403(votar(db, { sugerenciaId: s.id, userId: U[5]!, responsable: "ex", decision: "APROBAR" })) // mandato vencido

    expect((await fichaPublica(db, W))?.sello.tipo).toBe("SEGUN_FUENTE")
    const v0 = await version()
    let r = await votar(db, { sugerenciaId: s.id, userId: U[1]!, responsable: "u1", decision: "APROBAR" })
    r = await votar(db, { sugerenciaId: s.id, userId: U[2]!, responsable: "u2", decision: "APROBAR" })
    expect(r).toMatchObject({ emitidos: 2, aprobada: false, aplicada: false, faltanVotos: 1 })
    expect((await db.dictionaryWord.findUnique({ where: { id: W } }))!.nasaYuwe).toBe("Kuse")

    // u3 primero pide cambios (2 de 3 = 66,7 %: no alcanza) y luego cambia su voto.
    await expect(votar(db, { sugerenciaId: s.id, userId: U[3]!, responsable: "u3", decision: "PEDIR_CAMBIOS" })).rejects.toThrow(/comentario/)
    r = await votar(db, { sugerenciaId: s.id, userId: U[3]!, responsable: "u3", decision: "PEDIR_CAMBIOS", comentario: "Revisar la nasal" })
    expect(r).toMatchObject({ emitidos: 3, porcentajeAFavor: 66.7, aplicada: false })
    r = await votar(db, { sugerenciaId: s.id, userId: U[3]!, responsable: "u3", decision: "APROBAR" })
    expect(r).toMatchObject({ emitidos: 3, aFavor: 3, aplicada: true })

    expect((await db.dictionaryWord.findUnique({ where: { id: W } }))!.nasaYuwe).toBe("Kũse")
    const e = await db.escritura.findUnique({ where: { id: `${W}-e` } })
    expect(e).toMatchObject({ forma: "Kũse", estado: "VALIDADO" })
    expect((await db.sugerencia.findUnique({ where: { id: s.id } }))!.estado).toBe("APROBADA")
    const ver = await db.version.findFirst({ where: { elemento: "FICHA", elementoId: W, sugerenciaId: s.id } })
    expect(ver?.datos).toMatchObject({ antes: "Kuse", despues: "Kũse" })
    const pub = await db.fichaPublicada.findUnique({ where: { fichaId: W } })
    expect(pub?.datos).toMatchObject({ nasaYuwe: "Kũse" })
    expect(await version()).toBeGreaterThan(v0)
    const vista = await fichaPublica(db, W)
    expect(vista?.sello).toMatchObject({ tipo: "VALIDADO", texto: "Validado por la comunidad" })
    expect(vista?.escrituras[0]).toMatchObject({ forma: "Kũse", territorio: "Territorio de prueba", territorioId: T })

    // Ya no se puede votar una sugerencia aplicada.
    await expect(votar(db, { sugerenciaId: s.id, userId: U[4]!, responsable: "u4", decision: "APROBAR" })).rejects.toThrow(/abierta/)
  })

  it("si el autor corrige la sugerencia, los votos anteriores dejan de contar", async () => {
    const s = await crearSugerencia(db, { tipo: "CAMBIAR", elemento: "GLOSA", elementoId: `${W}-g`, campo: "texto", valor: "ItVoto Caña dulce" }, U[0]!)
    await votar(db, { sugerenciaId: s.id, userId: U[1]!, responsable: "u1", decision: "APROBAR" })
    await votar(db, { sugerenciaId: s.id, userId: U[2]!, responsable: "u2", decision: "APROBAR" })
    await editarSugerencia(db, s.id, U[0]!, { valor: "ItVoto Caña de azúcar" })
    const r = await votar(db, { sugerenciaId: s.id, userId: U[3]!, responsable: "u3", decision: "APROBAR" })
    expect(r).toMatchObject({ emitidos: 1, aplicada: false })
    const d = await detalleSugerencia(db, s.id, U[1]!)
    expect(d?.puedoVotar).toBe(true)
    expect(d?.votos.filter((v) => v.vigente)).toHaveLength(1)
  })

  it("retirar exige motivo y se aprueba como cualquier otra sugerencia (archiva, no borra)", async () => {
    expect(() => validarNueva({ tipo: "RETIRAR", fichaId: W2, motivo: "  " })).toThrow(/motivo/)
    const s = await crearSugerencia(db, { tipo: "RETIRAR", fichaId: W2, conservarId: W, motivo: "Duplicada de Caña" }, U[0]!)
    for (const u of U.slice(1, 4)) await votar(db, { sugerenciaId: s.id, userId: u, responsable: u, decision: "APROBAR" })
    expect((await db.dictionaryWord.findUnique({ where: { id: W2 } }))!.status).toBe("ARCHIVED")
    expect((await db.ficha.findUnique({ where: { id: W2 } }))!.estado).toBe("RETIRADO")
    const log = await db.auditLog.findFirst({ where: { wordId: W2, action: "ARCHIVE" } })
    expect(JSON.parse(log!.changes!)).toMatchObject({ motivo: "Duplicada de Caña", conservada: W })
  })

  it("una ficha nueva propuesta por un colaborador se publica solo al aprobarse", async () => {
    const s = await crearSugerencia(db, { tipo: "CREAR", spanish: "ItVoto Montaña", nasaYuwe: "Tuwe", territorioId: T }, U[0]!)
    const antes = await db.dictionaryWord.count({ where: { spanish: "ItVoto Montaña" } })
    expect(antes).toBe(0)
    const bandeja = await listarBandeja(db, U[1]!, { territorioId: T, pendientesDe: U[1]! })
    expect(bandeja.map((b) => b.id)).toContain(s.id)
    await votar(db, { sugerenciaId: s.id, userId: U[1]!, responsable: "u1", decision: "APROBAR" })
    await votar(db, { sugerenciaId: s.id, userId: U[2]!, responsable: "u2", decision: "APROBAR" })
    await votar(db, { sugerenciaId: s.id, userId: U[3]!, responsable: "u3", decision: "APROBAR" })
    await votar(db, { sugerenciaId: s.id, userId: U[4]!, responsable: "u4", decision: "RECHAZAR", comentario: "No estoy de acuerdo" }).catch(() => {})
    const w = await db.dictionaryWord.findFirst({ where: { spanish: "ItVoto Montaña" } })
    expect(w).toMatchObject({ nasaYuwe: "Tuwe", status: "PUBLISHED" })
    const f = await db.ficha.findUnique({ where: { id: w!.id }, include: { escrituras: true, glosas: true } })
    expect(f?.estado).toBe("VALIDADO")
    expect(f?.escrituras[0]).toMatchObject({ forma: "Tuwe", territorioId: T, origen: "COMUNIDAD" })
  })
})
