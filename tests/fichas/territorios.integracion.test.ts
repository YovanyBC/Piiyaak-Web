import "../fase-a/test-db"
import { describe, it, expect, beforeAll, afterAll } from "vitest"
import { testDb, disconnectTestDb } from "../fase-a/test-db"
import { crearSugerencia, votar } from "@/lib/fichas/sugerencias"
import { agregarSugeridas, crearTaller, guardarFicha } from "@/lib/fichas/talleres"
import { detalleTerritorio, guardarIdentidad } from "@/lib/fichas/territorios"
import { fichaPublica } from "@/lib/fichas/ficha-publica"
import { aplicarMigracion } from "@/lib/fichas/aplicar-migracion"
import { MIGRACION_TERRITORIOS } from "@/lib/fichas/migracion-territorios"
import { copiarATerritorios } from "@/lib/fichas/editar-escrituras"
import { aplicarTerritorio } from "@/lib/fichas/territorio-formas"

/**
 * Territorios contra MariaDB: identidad, escrituras de otros territorios
 * (por sugerencia y por taller) sin tocar la principal, y la página pública.
 */
const P = "itterr"
const db = testDb()
const A = `${P}-a` // territorio de la escritura principal
const B = `${P}-b` // otro territorio
const C = `${P}-c` // un tercero, para copiar formas
const U = [0, 1, 2, 3, 4].map((i) => `${P}-u${i}`)
const W = [`${P}-w1`, `${P}-w2`, `${P}-w3`]

async function limpiar() {
  const talleres = await db.taller.findMany({ where: { territorioId: { in: [A, B] } }, select: { id: true } })
  await db.revision.deleteMany({ where: { tallerId: { in: talleres.map((t) => t.id) } } })
  await db.taller.deleteMany({ where: { territorioId: { in: [A, B] } } })
  const sugs = await db.sugerencia.findMany({ where: { autorId: { in: U } }, select: { id: true } })
  await db.version.deleteMany({ where: { OR: [{ elementoId: { in: W } }, { sugerenciaId: { in: sugs.map((s) => s.id) } }] } })
  await db.sugerencia.deleteMany({ where: { autorId: { in: U } } })
  await db.ficha.deleteMany({ where: { id: { in: W } } })
  await db.auditLog.deleteMany({ where: { OR: [{ wordId: { in: W } }, { entityId: { in: [A, B] } }] } })
  await db.dictionaryWord.deleteMany({ where: { id: { in: W } } })
  await db.miembroTerritorio.deleteMany({ where: { territorioId: { in: [A, B] } } })
  await db.territorio.deleteMany({ where: { id: { in: [A, B, C] } } })
  await db.mediaAsset.deleteMany({ where: { objectKey: { startsWith: `${P}/` } } })
  await db.user.deleteMany({ where: { id: { in: U } } })
}

beforeAll(async () => {
  await limpiar()
  await db.territorio.create({ data: { id: A, nombre: "A", corto: "A", publico: true } })
  await db.territorio.create({ data: { id: B, nombre: "B", corto: "B", publico: true, minimoVotos: 2 } })
  await db.territorio.create({ data: { id: C, nombre: "C", corto: "C", publico: true } })
  for (const id of U) await db.user.create({ data: { id, email: `${id}@test.local`, name: id } })
  for (const id of U.slice(1, 4)) await db.miembroTerritorio.create({ data: { userId: id, territorioId: B, rol: "REPRESENTANTE" } })
  for (const [i, id] of W.entries()) {
    await db.dictionaryWord.create({
      data: { id, spanish: `ItTerr ${i}`, nasaYuwe: `Yat${i}`, status: "PUBLISHED", illustrationUrl: i === 2 ? "https://x/i.png" : null },
    })
    await db.ficha.create({ data: { id, codigo: `C-${id}`, slug: id, estado: "SEGUN_FUENTE" } })
    await db.glosa.create({ data: { fichaId: id, texto: `ItTerr ${i}`, textoBusqueda: `itterr ${i}`, principal: true, estado: "SEGUN_FUENTE" } })
    await db.escritura.create({
      data: { id: `${id}-e`, codigo: `F-${id}`, fichaId: id, forma: `Yat${i}`, formaBusqueda: `yat${i}`, territorioId: A, estado: "SEGUN_FUENTE", principal: true },
    })
  }
})

afterAll(async () => {
  await limpiar()
  await disconnectTestDb()
})

describe("territorios contra MariaDB", () => {
  it("la migración de identidad ya figura aplicada (misma suma que prisma migrate deploy)", async () => {
    expect(await aplicarMigracion(db, MIGRACION_TERRITORIOS)).toEqual({ estado: "ya-aplicada" })
  })

  it("guarda la identidad y recalcula el nombre visible", async () => {
    await guardarIdentidad(db, B, { nombreNasa: "Kwẽe Zi'j", nombreOficial: "Resguardo Indígena de Prueba", otrosNombres: "Wila; Mesa" }, U[0]!)
    const t = await db.territorio.findUnique({ where: { id: B } })
    expect(t).toMatchObject({ nombre: "Kwẽe Zi'j (Resguardo Indígena de Prueba)", corto: "Kwẽe Zi'j", otrosNombres: ["Wila", "Mesa"] })
  })

  it("agregar la escritura de otro territorio no cambia la principal", async () => {
    const s = await crearSugerencia(db, { tipo: "AGREGAR_ESCRITURA", fichaId: W[0]!, territorioId: B, forma: "Yät0" }, U[0]!)
    expect(s.territorioId).toBe(B) // votan los representantes de B
    await votar(db, { sugerenciaId: s.id, userId: U[1]!, responsable: "u1", decision: "APROBAR" })
    const r = await votar(db, { sugerenciaId: s.id, userId: U[2]!, responsable: "u2", decision: "APROBAR" })
    expect(r.aplicada).toBe(true)
    expect((await db.dictionaryWord.findUnique({ where: { id: W[0]! } }))!.nasaYuwe).toBe("Yat0")
    const pub = await fichaPublica(db, W[0]!)
    expect(pub?.escrituras.map((e) => [e.forma, e.territorioId, e.principal, e.sello.tipo])).toEqual([
      ["Yat0", A, true, "SEGUN_FUENTE"],
      ["Yät0", B, false, "VALIDADO"],
    ])
    // Una segunda escritura del mismo territorio se rechaza: se corrige la existente.
    await expect(crearSugerencia(db, { tipo: "AGREGAR_ESCRITURA", fichaId: W[0]!, territorioId: B, forma: "Otra" }, U[0]!)).rejects.toThrow(/ya tiene/)
  })

  it("el consenso de un taller de otro territorio agrega su escritura; las 10 sugeridas priorizan las ilustradas", async () => {
    const t = await crearTaller(db, { id: U[1]!, role: "user" }, { territorioId: B, fecha: "2026-12-30" })
    const n = await agregarSugeridas(db, { id: U[1]!, role: "user" }, t.id, 10)
    expect(n).toBeGreaterThanOrEqual(2) // W1 y W2 (W0 ya tiene escritura de B)
    const agenda = await db.tallerFicha.findMany({ where: { tallerId: t.id }, orderBy: { orden: "asc" } })
    expect(agenda.map((a) => a.fichaId)).not.toContain(W[0])
    expect(agenda.findIndex((a) => a.fichaId === W[2])).toBeLessThan(agenda.findIndex((a) => a.fichaId === W[1]))

    const r = await guardarFicha(db, { id: U[1]!, role: "user" }, t.id, W[1]!, { escrituraPropuesta: "Yäth1", resultado: "CONSENSO" })
    const s = await db.sugerencia.findUnique({ where: { id: r.sugerenciaId! } })
    expect(s).toMatchObject({ tipo: "CREAR", elemento: "ESCRITURA", territorioId: B })
    await votar(db, { sugerenciaId: s!.id, userId: U[2]!, responsable: "u2", decision: "APROBAR", tallerId: t.id })
    await votar(db, { sugerenciaId: s!.id, userId: U[3]!, responsable: "u3", decision: "APROBAR", tallerId: t.id })
    expect((await db.escritura.findFirst({ where: { fichaId: W[1]!, territorioId: B } }))?.forma).toBe("Yäth1")
    expect((await db.escritura.findUnique({ where: { id: `${W[1]}-e` } }))?.forma).toBe("Yat1")

    const d = await detalleTerritorio(db, B)
    expect(d?.avance).toMatchObject({ palabras: 2, validadas: 2, representantes: 3, meta: 10 })
    expect(d?.talleres[0]).toMatchObject({ consenso: 1 })
    expect(d?.palabras.map((p) => p.forma).sort()).toEqual(["Yäth1", "Yät0"].sort())
  })

  it("copiar una forma a otros territorios comparte el audio (no hay que grabarla otra vez)", async () => {
    const asset = await db.mediaAsset.create({ data: { objectKey: `${P}/kiwe.mp3`, filename: "kiwe.mp3", mimeType: "audio/mpeg", size: 10 } })
    const b = await db.escritura.findFirstOrThrow({ where: { fichaId: W[0]!, territorioId: B } })
    await db.audio.create({ data: { escrituraId: b.id, mediaAssetId: asset.id, estado: "SEGUN_FUENTE", nota: "prueba" } })
    expect(await copiarATerritorios(db, b.id, [C, B], "prueba")).toBe(1) // B ya la tiene
    const pub = await fichaPublica(db, W[0]!)
    const enC = pub?.escrituras.find((e) => e.territorioId === C)
    expect(enC).toMatchObject({ forma: b.forma })
    expect(enC?.audios[0]?.url).toContain(`${P}/kiwe.mp3`)
    // La vista previa con «Mi territorio» usa el audio de esa forma.
    const [w] = await aplicarTerritorio(db, [{ id: W[0]!, nasaYuwe: "Yat0", audioUrl: "principal.mp3" }], C)
    expect(w).toMatchObject({ nasaYuwe: b.forma, audioUrl: expect.stringContaining(`${P}/kiwe.mp3`) })
  })
})
