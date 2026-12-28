import "../fase-a/test-db"
import { describe, it, expect, beforeAll, afterAll } from "vitest"
import { testDb, disconnectTestDb } from "../fase-a/test-db"
import { decidirAudio, guardarAudio, permisosAudio, planAudios } from "@/lib/fichas/audios-territorio"

/**
 * Audios por territorio contra MariaDB: permisos por rol, matching exacto
 * (homónimos y pista en español), publicación directa o en revisión.
 */
const P = "itaud"
const db = testDb()
const T = `${P}-t`
const OTRO = `${P}-o`
const REP = `${P}-rep`
const COL = `${P}-col`
const NADIE = `${P}-nadie`
const W = [`${P}-w1`, `${P}-w2`, `${P}-w3`] // Uh (águila), Uh (sembrar), A'te

async function limpiar() {
  await db.audio.deleteMany({ where: { escritura: { territorioId: { in: [T, OTRO] } } } })
  await db.version.deleteMany({ where: { elementoId: { in: W } } })
  await db.ficha.deleteMany({ where: { id: { in: W } } })
  await db.dictionaryWord.deleteMany({ where: { id: { in: W } } })
  await db.persona.deleteMany({ where: { territorioId: T } })
  await db.miembroTerritorio.deleteMany({ where: { territorioId: { in: [T, OTRO] } } })
  await db.territorio.deleteMany({ where: { id: { in: [T, OTRO] } } })
  await db.mediaAsset.deleteMany({ where: { objectKey: { startsWith: `${P}/` } } })
  await db.user.deleteMany({ where: { id: { in: [REP, COL, NADIE] } } })
}

beforeAll(async () => {
  process.env.R2_PUBLIC_BASE_URL ??= "https://r2.test"
  await limpiar()
  await db.territorio.create({ data: { id: T, nombre: "T", corto: "T", publico: true } })
  await db.territorio.create({ data: { id: OTRO, nombre: "O", corto: "O", publico: true } })
  for (const id of [REP, COL, NADIE]) await db.user.create({ data: { id, email: `${id}@test.local`, name: id } })
  await db.miembroTerritorio.create({ data: { userId: REP, territorioId: T, rol: "REPRESENTANTE" } })
  await db.miembroTerritorio.create({ data: { userId: COL, territorioId: T, rol: "COLABORADOR" } })
  const datos: [string, string, string][] = [
    [W[0]!, "Águila", "Uh"],
    [W[1]!, "Sembrar", "Uh"],
    [W[2]!, "Luna", "A'te"],
  ]
  for (const [id, spanish, forma] of datos) {
    await db.dictionaryWord.create({ data: { id, spanish, nasaYuwe: forma, status: "PUBLISHED" } })
    await db.ficha.create({ data: { id, codigo: `C-${id}`, slug: id, estado: "SEGUN_FUENTE" } })
    await db.escritura.create({
      data: { id: `${id}-e`, codigo: `F-${id}`, fichaId: id, forma, formaBusqueda: forma.toLowerCase(), territorioId: T, estado: "SEGUN_FUENTE", principal: true },
    })
  }
  for (const k of ["a", "b"]) await db.mediaAsset.create({ data: { objectKey: `${P}/${k}.mp3`, filename: `${k}.mp3`, mimeType: "audio/mpeg", size: 1 } })
})

afterAll(async () => {
  await limpiar()
  await disconnectTestDb()
})

describe("audios por territorio", () => {
  it("permisos: representante directo, colaborador en revisión, sin rol nada", async () => {
    expect((await permisosAudio(db, { id: REP })).find((t) => t.id === T)).toMatchObject({ modo: "directo", aprueba: true })
    expect((await permisosAudio(db, { id: COL })).find((t) => t.id === T)).toMatchObject({ modo: "revision", aprueba: false })
    expect((await permisosAudio(db, { id: NADIE })).find((t) => t.id === T)).toBeUndefined()
  })

  it("homónimos van a todas; la pista en español elige una; saltillo y mayúsculas", async () => {
    const plan = await planAudios(db, T, ["uh.mp3", "Uh (águila).mp3", "A'TE.ogg", "Ate.mp3"])
    expect(plan[0]!.escrituras.map((e) => e.id).sort()).toEqual([`${W[0]}-e`, `${W[1]}-e`])
    expect(plan[1]!.escrituras.map((e) => e.id)).toEqual([`${W[0]}-e`])
    expect(plan[2]!.escrituras.map((e) => e.id)).toEqual([`${W[2]}-e`])
    expect(plan[3]!.escrituras).toEqual([])
  })

  it("el representante publica; el colaborador queda en revisión hasta que lo aprueban", async () => {
    const r1 = await guardarAudio(db, {
      territorioId: T, objectKey: `${P}/a.mp3`, escrituraIds: [`${W[0]}-e`, `${W[1]}-e`],
      hablante: { nombre: "Adriana" }, usuario: { id: REP }, modo: "directo",
    })
    expect(r1).toEqual({ guardados: 2, estado: "SEGUN_FUENTE" })
    const r2 = await guardarAudio(db, {
      territorioId: T, objectKey: `${P}/b.mp3`, escrituraIds: [`${W[2]}-e`, "otra-territorio"],
      hablante: { nombre: "Adriana" }, usuario: { id: COL }, modo: "revision",
    })
    expect(r2).toEqual({ guardados: 1, estado: "EN_REVISION" })
    expect(await db.persona.count({ where: { territorioId: T, nombre: "Adriana" } })).toBe(1)
    const pendiente = await db.audio.findFirst({ where: { escrituraId: `${W[2]}-e` } })
    await expect(decidirAudio(db, pendiente!.id, true, { id: COL }, [])).rejects.toThrow(/No puedes/)
    await decidirAudio(db, pendiente!.id, true, { id: REP }, [T])
    expect((await db.audio.findUnique({ where: { id: pendiente!.id } }))!.estado).toBe("SEGUN_FUENTE")
  })
})
