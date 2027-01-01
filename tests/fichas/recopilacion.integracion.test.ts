import "../fase-a/test-db"
import { describe, it, expect, beforeAll, afterAll } from "vitest"
import { testDb, disconnectTestDb } from "../fase-a/test-db"
import { asegurarFuentes } from "@/lib/fichas/fuentes"
import { aplicarRecopilacion, planificarRecopilacion } from "@/lib/fichas/recopilacion"
import { fichaPublica } from "@/lib/fichas/ficha-publica"

/** Recopilación S02 contra MariaDB: solo agrega formas del territorio, «según la fuente». */
const P = "itrecop"
const db = testDb()
const A = `${P}-a`
const B = `${P}-b`
const W = [`${P}-w1`, `${P}-w2`, `${P}-w3`]

async function limpiar() {
  await db.version.deleteMany({ where: { elementoId: { in: W } } })
  await db.ficha.deleteMany({ where: { id: { in: W } } })
  await db.mediaAsset.deleteMany({ where: { id: `${P}-m` } })
  await db.dictionaryWord.deleteMany({ where: { id: { in: W } } })
  await db.territorio.deleteMany({ where: { id: { in: [A, B] } } })
}

beforeAll(async () => {
  await limpiar()
  await asegurarFuentes(db)
  await db.territorio.create({ data: { id: A, nombre: "A", corto: "A", publico: true } })
  await db.territorio.create({ data: { id: B, nombre: "B", corto: "B", publico: true } })
  const esp = ["itrecop perro", "itrecop casa", "itrecop casa"] // dos fichas con el mismo español
  for (const [i, id] of W.entries()) {
    await db.dictionaryWord.create({ data: { id, spanish: esp[i]!, nasaYuwe: `Rc${i}`, status: "PUBLISHED" } })
    await db.ficha.create({ data: { id, codigo: `C-${id}`, slug: id, estado: "SEGUN_FUENTE" } })
    await db.glosa.create({ data: { fichaId: id, texto: esp[i]!, textoBusqueda: esp[i]!, principal: true, estado: "SEGUN_FUENTE" } })
    await db.escritura.create({
      data: { codigo: `F-${id}`, fichaId: id, forma: `Rc${i}`, formaBusqueda: `rc${i}`, territorioId: A, fuenteId: "fuente-s01", estado: "SEGUN_FUENTE", principal: true },
    })
  }
})

afterAll(async () => {
  await limpiar()
  await disconnectTestDb()
})

describe("recopilación por territorio contra MariaDB", () => {
  it("las fuentes de PIIYAAK quedan con su texto", async () => {
    const s1 = await db.fuente.findUnique({ where: { id: "fuente-s01" } })
    const s2 = await db.fuente.findUnique({ where: { id: "fuente-s02" } })
    expect(s1?.corto).toBe("Propuesta PIIYAAK")
    expect(s2?.corto).toBe("Recopilación PIIYAAK")
    expect(s2?.autor).toContain("Kwe'w yuwe piiynxi yat")
  })

  it("revisa, agrega solo lo nuevo y lo marca según la fuente", async () => {
    const texto = "# comentario\nItRecop Perro ; Älku ; Cartilla 1, pág. 12\nitrecop casa ; Yät\nnadaquever ; Xx\nsolo español"
    const plan = await planificarRecopilacion(db, B, texto)
    expect(plan.map((l) => l.estado)).toEqual(["NUEVA", "AMBIGUA", "SIN_FICHA", "INVALIDA"])

    const r = await aplicarRecopilacion(db, { territorioId: B, fuenteId: "fuente-s02", texto, userId: "x", responsable: "prueba" })
    expect(r.agregadas).toBe(1)
    const e = await db.escritura.findFirst({ where: { fichaId: W[0]!, territorioId: B } })
    expect(e).toMatchObject({ forma: "Älku", estado: "SEGUN_FUENTE", principal: false, fuenteId: "fuente-s02", rasgos: { referencia: "Cartilla 1, pág. 12" } })
    expect((await db.dictionaryWord.findUnique({ where: { id: W[0]! } }))!.nasaYuwe).toBe("Rc0")

    const pub = await fichaPublica(db, W[0]!)
    expect(pub?.sello).toMatchObject({ texto: "Propuesta PIIYAAK", codigo: "S01" })
    expect(pub?.escrituras[1]).toMatchObject({ referencia: "Cartilla 1, pág. 12", sello: { texto: "Recopilación PIIYAAK" } })

    // En la línea ambigua, la persona escoge la ficha en el desplegable.
    const amb = plan[1]!
    expect(amb.candidatas.map((c) => c.fichaId).sort()).toEqual([W[1], W[2]].sort())
    const r2 = await aplicarRecopilacion(db, { territorioId: B, fuenteId: "fuente-s02", texto, asignaciones: { [amb.linea]: W[2]! }, userId: "x", responsable: "prueba" })
    expect(r2.agregadas).toBe(1)
    expect((await db.escritura.findFirst({ where: { fichaId: W[2]!, territorioId: B } }))?.forma).toBe("Yät")

    // La app recibe la forma de cada territorio para buscar sin conexión.
    await db.mediaAsset.create({
      data: { id: `${P}-m`, objectKey: `audio/${P}.mp3`, filename: "a.mp3", mimeType: "audio/mpeg", size: 1 },
    })
    const esc = await db.escritura.findFirst({ where: { fichaId: W[2]!, territorioId: B } })
    await db.audio.create({ data: { escrituraId: esc!.id, mediaAssetId: `${P}-m`, estado: "SEGUN_FUENTE" } })
    const { GET } = await import("@/app/api/buscar/indice/route")
    const res = await GET()
    expect(res.status).toBe(200)
    const d = await res.json()
    expect(d.territorios[B]).toBe("B")
    expect(d.formas[W[2]!][B][0]).toBe("Yät")
    expect(d.formas[W[2]!][B][1]).toContain(`audio/${P}.mp3`)
    expect(d.formas[W[2]!][A]).toEqual(["Rc2", null, 0])
    expect(Array.isArray(d.indice)).toBe(true)

    // Una parte del español basta: «jigra» encuentra «Jigra, morral, mochila».
    await db.glosa.updateMany({ where: { fichaId: W[0]! }, data: { texto: "ItRecop perro, can", textoBusqueda: "itrecop perro, can" } })
    const p3 = await planificarRecopilacion(db, A + "x", "itrecop perro ; Älku")
    expect(p3[0]).toMatchObject({ estado: "NUEVA", fichaId: W[0] })

    // Repetir no duplica.
    expect((await aplicarRecopilacion(db, { territorioId: B, fuenteId: "fuente-s02", texto, asignaciones: { [amb.linea]: W[2]! }, userId: "x", responsable: "prueba" })).agregadas).toBe(0)
  })
})
