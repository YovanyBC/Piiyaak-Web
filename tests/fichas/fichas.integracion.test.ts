import "../fase-a/test-db"
import { describe, it, expect, afterAll, vi } from "vitest"

vi.mock("@/lib/auth", () => ({
  requireRole: vi.fn(async () => ({ session: { user: { id: "admin-test", name: "Admin", role: "admin" } }, error: null })),
}))
import { testDb, disconnectTestDb } from "../fase-a/test-db"
import { planificarMigracion, type PalabraOrigen } from "@/lib/fichas/migrar-palabras"
import { construirPublicadas } from "@/lib/fichas/ficha-publicada"
import { aplicarPlan, type DbFichas } from "@/lib/fichas/aplicar-plan"
import { aplicarMigracionFichas } from "@/lib/fichas/aplicar-migracion"
import { MIGRACION_CHECKSUM, MIGRACION_NOMBRE } from "@/lib/fichas/migracion-sql"

/**
 * Fases 1 y 2 contra MariaDB real (la de CI): la migración crea las tablas y
 * `aplicarPlan` escribe con claves foráneas, enums y JSON reales. Usa ids con
 * prefijo propio y limpia al final; nunca toca `DictionaryWord`.
 */
const P = "itfichas"
const palabras: PalabraOrigen[] = [
  { id: `${P}-1`, spanish: "Frijol", nasaYuwe: "Us", category: "sustantivo", culturalContext: "Vegetal - Grano", examples: null, audioUrl: null, illustrationUrl: null, status: "PUBLISHED", createdAt: new Date(2026, 0, 1) },
  { id: `${P}-2`, spanish: "Entregar", nasaYuwe: "Ũs", category: "verbo", culturalContext: null, examples: null, audioUrl: null, illustrationUrl: null, status: "PUBLISHED", createdAt: new Date(2026, 0, 2) },
  { id: `${P}-3`, spanish: "Yo (Femenino)", nasaYuwe: "U’w", category: "pronombre", culturalContext: null, examples: null, audioUrl: null, illustrationUrl: null, status: "DRAFT", createdAt: new Date(2026, 0, 3) },
]

const db = testDb()
const ids = palabras.map((p) => p.id)

async function limpiar() {
  // El plan usa códigos fijos (C-00001…, F-00001…). Otras pruebas que pasan
  // por las rutas del panel crean fichas con el puente panel → fichas y
  // pueden haber tomado esos códigos en esta base de pruebas: se liberan.
  await db.escritura.deleteMany({ where: { codigo: { in: ["F-00001", "F-00002", "F-00003"] } } })
  await db.ficha.deleteMany({ where: { codigo: { in: ["C-00001", "C-00002", "C-00003"] } } })
  await db.fichaPublicada.deleteMany({ where: { fichaId: { in: ids } } })
  await db.version.deleteMany({ where: { elementoId: { in: ids } } })
  await db.ficha.deleteMany({ where: { id: { in: ids } } }) // cascada: glosas, escrituras, temas de ficha
  await db.sugerencia.deleteMany({ where: { fichaId: { in: ids } } })
  await db.tema.deleteMany({ where: { id: { in: ["tema-vegetal-grano", "tema-plantas--hortalizas-y-granos", "tema-acciones--dar-y-recibir"] } } })
  await db.tema.deleteMany({ where: { id: { in: ["tema-vegetal", "tema-plantas", "tema-acciones"] } } })
}

afterAll(async () => {
  await limpiar()
  await disconnectTestDb()
})

describe("modelo por conceptos contra MariaDB", () => {
  it("la migración embebida reconoce la que aplicó prisma migrate deploy (misma suma)", async () => {
    const filas = await db.$queryRawUnsafe<{ checksum: string }[]>(
      "SELECT checksum FROM `_prisma_migrations` WHERE migration_name = ?",
      MIGRACION_NOMBRE
    )
    expect(filas[0]?.checksum).toBe(MIGRACION_CHECKSUM)
    expect(await aplicarMigracionFichas(db)).toEqual({ estado: "ya-aplicada" })
  })


  it("aplica el plan y repetirlo no duplica nada (idempotente)", async () => {
    await limpiar()
    const plan = planificarMigracion(palabras, [], "")
    const publicadas = construirPublicadas(plan, palabras)

    const primera = await aplicarPlan(db as unknown as DbFichas, plan, publicadas)
    expect(primera).toMatchObject({ ficha: 3, glosa: 3, escritura: 3, version: 3, fichaPublicada: 2 })

    const segunda = await aplicarPlan(db as unknown as DbFichas, plan, publicadas)
    expect(segunda).toMatchObject({ ficha: 0, glosa: 0, escritura: 0, version: 0, fichaPublicada: 0 })

    const ficha = await db.ficha.findUnique({
      where: { id: `${P}-3` },
      include: { glosas: true, escrituras: { include: { territorio: true, fuente: true } } },
    })
    expect(ficha?.estado).toBe("BORRADOR")
    expect(ficha?.glosas[0]?.texto).toBe("Yo")
    expect(ficha?.escrituras[0]).toMatchObject({ forma: "U'w", formaBusqueda: "uw", rasgos: { generoHablante: "femenino" } })
    expect(ficha?.escrituras[0]?.territorio?.publico).toBe(true)
    expect(ficha?.escrituras[0]?.fuente?.codigo).toBe("S01")
  })

  it("la forma distingue ũ de u; la clave de búsqueda las iguala", async () => {
    const exacta = await db.escritura.findMany({ where: { fichaId: { in: ids }, forma: "Us" } })
    expect(exacta.map((e) => e.fichaId)).toEqual([`${P}-1`])
    const busqueda = await db.escritura.findMany({ where: { fichaId: { in: ids }, formaBusqueda: "us" } })
    expect(busqueda).toHaveLength(2)
  })

  it("la ficha publicada conserva los campos que usa la app actual", async () => {
    const pub = await db.fichaPublicada.findUnique({ where: { fichaId: `${P}-1` } })
    expect(pub?.datos).toMatchObject({ spanish: "Frijol", nasaYuwe: "Us", category: "sustantivo", temas: ["Vegetal › Grano"] })
  })
})

describe("ajustes de clasificación contra MariaDB", () => {
  it("asigna categoría y temas, retira un duplicado con motivo y deja versiones", async () => {
    const { POST } = await import("@/app/api/admin/fichas/clasificacion/route")
    const cuerpo = {
      categoriasNuevas: [{ id: "interrogativo", nombre: "Interrogativo" }],
      categorias: [{ fichaId: `${P}-3`, categoriaId: "interrogativo" }],
      temas: {
        arbol: [
          { nombre: "Plantas", hijos: ["Hortalizas y granos"] },
          { nombre: "Acciones", hijos: ["Dar y recibir"] },
        ],
        asignaciones: [
          { fichaId: `${P}-1`, ruta: ["Plantas", "Hortalizas y granos"] },
          { fichaId: `${P}-2`, ruta: ["Acciones", "Dar y recibir"] },
        ],
      },
      retirar: [{ fichaId: `${P}-2`, conservarId: `${P}-1`, motivo: "prueba de retiro" }],
    }
    const req = (q: string) =>
      new Request(`http://localhost/api/admin/fichas/clasificacion${q}`, { method: "POST", body: JSON.stringify(cuerpo) })

    const ensayo = await (await POST(req(""))).json()
    expect(ensayo).toMatchObject({ modo: "ensayo", errores: [] })
    expect(await db.ficha.findUnique({ where: { id: `${P}-2` } })).toMatchObject({ estado: "SEGUN_FUENTE" })

    const res = await POST(req("?aplicar=1"))
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.resultado).toMatchObject({ categoriasAsignadas: 1, asignacionesTema: 2, retiradas: 1 })

    expect(await db.ficha.findUnique({ where: { id: `${P}-3` } })).toMatchObject({ categoriaId: "interrogativo" })
    expect(await db.ficha.findUnique({ where: { id: `${P}-2` } })).toMatchObject({ estado: "RETIRADO" })
    expect(await db.fichaPublicada.findUnique({ where: { fichaId: `${P}-2` } })).toBeNull()
    const sug = await db.sugerencia.findFirst({ where: { fichaId: `${P}-2`, tipo: "RETIRAR" } })
    expect(sug?.contenido).toMatchObject({ motivo: "prueba de retiro", conservarId: `${P}-1` })
    const versiones = await db.version.findMany({ where: { elementoId: `${P}-2` }, orderBy: { numero: "asc" } })
    expect(versiones.map((x) => x.numero)).toEqual([1, 2])
    expect(await db.fichaTema.findMany({ where: { fichaId: `${P}-1` } })).toEqual([
      { fichaId: `${P}-1`, temaId: "tema-plantas--hortalizas-y-granos" },
    ])

    // Repetirlo no vuelve a retirar ni duplica versiones de retiro.
    const otra = await (await POST(req("?aplicar=1"))).json()
    expect(otra.resultado).toMatchObject({ retiradas: 0, categoriasAsignadas: 0 })
  })
})

