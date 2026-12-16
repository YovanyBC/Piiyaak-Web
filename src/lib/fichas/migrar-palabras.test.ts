import { describe, it, expect, vi } from "vitest"
import { planificarMigracion, resumenPlan, urlAClave, type PalabraOrigen } from "./migrar-palabras"
import { construirPublicadas } from "./ficha-publicada"
import { aplicarPlan, type DbFichas } from "./aplicar-plan"

const BASE = "https://pub.example.r2.dev"
let n = 0
const palabra = (p: Partial<PalabraOrigen>): PalabraOrigen => ({
  id: `w${++n}`,
  spanish: "Agua",
  nasaYuwe: "Yu'",
  category: "sustantivo",
  culturalContext: "Palabra de la lengua Nasa Yuwe, dialecto Wila",
  examples: "[]",
  audioUrl: null,
  illustrationUrl: null,
  status: "PUBLISHED",
  createdAt: new Date(2026, 10, n),
  ...p,
})

describe("planificarMigracion", () => {
  it("conserva el id de la palabra como id de la ficha y numera en orden de creación", () => {
    const a = palabra({ id: "b", createdAt: new Date(2026, 0, 2) })
    const b = palabra({ id: "a", createdAt: new Date(2026, 0, 1), spanish: "Casa", nasaYuwe: "Yat" })
    const plan = planificarMigracion([a, b], [], BASE)
    expect(plan.fichas.map((f) => [f.id, f.codigo])).toEqual([
      ["a", "C-00001"],
      ["b", "C-00002"],
    ])
    expect(plan.fichas[0]!.slug).toBe("yat-c00001")
  })

  it("publicada → SEGUN_FUENTE; borrador → BORRADOR; archivada → RETIRADO", () => {
    const plan = planificarMigracion(
      [
        palabra({ status: "PUBLISHED" }),
        palabra({ status: "DRAFT", nasaYuwe: "Kiwe", spanish: "Tierra" }),
        palabra({ status: "ARCHIVED", nasaYuwe: "Nasa", spanish: "Persona" }),
      ],
      [],
      BASE
    )
    expect(plan.fichas.map((f) => f.estado)).toEqual(["SEGUN_FUENTE", "BORRADOR", "RETIRADO"])
  })

  it("crea glosa principal y escritura de Wila con forma normalizada y clave de búsqueda", () => {
    const plan = planificarMigracion([palabra({ nasaYuwe: "Yu’ " })], [], BASE)
    expect(plan.glosas[0]).toMatchObject({ texto: "Agua", textoBusqueda: "agua", principal: true })
    expect(plan.escrituras[0]).toMatchObject({
      forma: "Yu'",
      formaBusqueda: "yu",
      territorioId: "wila",
      fuenteId: "fuente-s01",
      origen: "FUENTE",
      alfabeto: "unificado",
    })
  })

  it("descarta la frase del dialecto Wila y convierte los temas en jerarquía", () => {
    const plan = planificarMigracion(
      [palabra({}), palabra({ culturalContext: "Animal - Mamífero salvaje", spanish: "Oso", nasaYuwe: "Wala" })],
      [],
      BASE
    )
    expect(plan.temas.map((t) => [t.id, t.padreId])).toEqual([
      ["tema-animal", null],
      ["tema-animal-mamifero-salvaje", "tema-animal"],
    ])
    expect(plan.fichaTemas).toHaveLength(1)
    expect(plan.fichas.every((f) => f.notaCultural === null)).toBe(true)
  })

  it("mueve las marcas entre paréntesis a datos y lo reporta", () => {
    const plan = planificarMigracion(
      [
        palabra({ spanish: "Amigo", nasaYuwe: "Namiku (Esp)" }),
        palabra({ spanish: "Yo (Femenino)", nasaYuwe: "U'w" }),
      ],
      [],
      BASE
    )
    expect(plan.fichas[0]!.prestamoLengua).toBe("español")
    expect(plan.escrituras[0]!.forma).toBe("Namiku")
    expect(plan.glosas[1]!.texto).toBe("Yo")
    expect(plan.escrituras[1]!.rasgos).toEqual({ generoHablante: "femenino" })
    expect(plan.casos.filter((c) => c.tipo === "MARCA_EXTRAIDA")).toHaveLength(2)
  })

  it("corrige errores conocidos de categoría y reporta las desconocidas", () => {
    const plan = planificarMigracion(
      [palabra({ category: "onamatopeya" }), palabra({ category: "Espacio", nasaYuwe: "Kxtha", spanish: "Lejos" })],
      [],
      BASE
    )
    expect(plan.fichas[0]!.categoriaId).toBe("onomatopeya")
    expect(plan.fichas[1]!.categoriaId).toBeNull()
    expect(plan.casos.some((c) => c.tipo === "CATEGORIA")).toBe(true)
  })

  it("señala letras de otro alfabeto sin corregirlas", () => {
    const plan = planificarMigracion([palabra({ nasaYuwe: "Üus", spanish: "X" })], [], BASE)
    expect(plan.escrituras[0]!.forma).toBe("Üus")
    expect(plan.escrituras[0]!.alfabeto).toBe("por_revisar")
    expect(plan.casos.some((c) => c.tipo === "ALFABETO")).toBe(true)
  })

  it("lista para revisión humana: misma escritura, mismo español y duplicados (no une nada)", () => {
    const plan = planificarMigracion(
      [
        palabra({ spanish: "Frijol", nasaYuwe: "Us" }),
        palabra({ spanish: "Entregar", nasaYuwe: "Us" }),
        palabra({ spanish: "Ciempiés", nasaYuwe: "Supil" }),
        palabra({ spanish: "Ciempies", nasaYuwe: "Tupil" }),
        palabra({ spanish: "Çbu", nasaYuwe: "Çbu" }),
        palabra({ spanish: "Çbu", nasaYuwe: "Çbu" }),
        palabra({ spanish: "Viejo", nasaYuwe: "Retirada", status: "ARCHIVED" }),
        palabra({ spanish: "Viejo", nasaYuwe: "Retirada", status: "ARCHIVED" }),
      ],
      [],
      BASE
    )
    const tipos = plan.casos.map((c) => c.tipo).sort()
    expect(tipos).toEqual(["DUPLICADO", "MISMA_ESCRITURA", "MISMO_ESPANOL"])
    expect(plan.fichas).toHaveLength(8)
  })

  it("enlaza audio e ilustración a MediaAsset y marca las ilustraciones hechas con IA", () => {
    const plan = planificarMigracion(
      [
        palabra({
          audioUrl: `${BASE}/audios/temp/yu.ogg`,
          illustrationUrl: `${BASE}/images/uuid.webp`,
        }),
        palabra({ nasaYuwe: "Yat", spanish: "Casa", audioUrl: `${BASE}/audios/perdido.ogg` }),
      ],
      [
        { id: "m1", objectKey: "audios/temp/yu.ogg", filename: "yu.ogg" },
        { id: "m2", objectKey: "images/uuid.webp", filename: "agua_ilustracion-digital_IA-Claude_PIIYAAK.webp" },
      ],
      BASE
    )
    expect(plan.audios).toEqual([{ id: `audio-${plan.fichas[0]!.id}`, escrituraId: plan.escrituras[0]!.id, mediaAssetId: "m1", estado: "SEGUN_FUENTE" }])
    expect(plan.ilustraciones[0]).toMatchObject({ mediaAssetId: "m2", generadaIa: true })
    expect(plan.casos.some((c) => c.tipo === "MEDIO_SIN_REGISTRO")).toBe(true)
  })

  it("los ejemplos completos pasan a revisión y los incompletos se reportan", () => {
    const plan = planificarMigracion(
      [
        palabra({ examples: '[{"spanish":"","nasaYuwe":"Extremidad"}]' }),
        palabra({ nasaYuwe: "Yat", spanish: "Casa", examples: '[{"spanish":"Mi casa","nasaYuwe":"Yat ũs"}]' }),
        palabra({ nasaYuwe: "Kiwe", spanish: "Tierra", examples: "no es json" }),
      ],
      [],
      BASE
    )
    expect(plan.casos.map((c) => c.tipo).sort()).toEqual(["EJEMPLO_INVALIDO", "EJEMPLO_POR_REVISAR"])
  })

  it("resumen cuenta filas y casos por tipo", () => {
    const plan = planificarMigracion([palabra({}), palabra({ nasaYuwe: "Yat", spanish: "Casa" })], [], BASE)
    expect(resumenPlan(plan)).toMatchObject({ fichas: 2, glosas: 2, escrituras: 2, casos: {} })
  })
})

describe("urlAClave", () => {
  it("reconoce URLs de R2 y de /api/media", () => {
    expect(urlAClave(`${BASE}/images/a.webp?v=1`, BASE)).toEqual({ key: "images/a.webp" })
    expect(urlAClave("/api/media/abc", BASE)).toEqual({ id: "abc" })
    expect(urlAClave("https://otro.com/x.png", BASE)).toBeNull()
  })
})

describe("construirPublicadas", () => {
  it("solo incluye lo visible y conserva los campos de hoy para la app actual", () => {
    const palabras = [
      palabra({ audioUrl: `${BASE}/audios/yu.ogg`, culturalContext: "Naturaleza" }),
      palabra({ status: "DRAFT", nasaYuwe: "Kiwe", spanish: "Tierra" }),
    ]
    const plan = planificarMigracion(palabras, [{ id: "m1", objectKey: "audios/yu.ogg", filename: "yu.ogg" }], BASE)
    const pub = construirPublicadas(plan, palabras)
    expect(pub).toHaveLength(1)
    expect(pub[0]).toMatchObject({
      id: palabras[0]!.id,
      spanish: "Agua",
      nasaYuwe: "Yu'",
      category: "sustantivo",
      categoria: "Sustantivo",
      audioUrl: `${BASE}/audios/yu.ogg`,
      temas: ["Naturaleza"],
    })
    expect(pub[0]!.escrituras[0]).toMatchObject({ territorioId: "wila", fuente: { codigo: "S01" } })
  })
})

describe("aplicarPlan", () => {
  const fakeDb = () => {
    const tablas = [
      "territorio", "territorioCercano", "fuente", "categoriaGramatical", "tema", "ficha", "fichaTema",
      "glosa", "escritura", "audio", "ilustracion", "version", "fichaPublicada",
    ] as const
    return Object.fromEntries(
      tablas.map((t) => [t, { createMany: vi.fn(async ({ data }: { data: unknown[] }) => ({ count: data.length })) }])
    ) as unknown as DbFichas & Record<string, { createMany: ReturnType<typeof vi.fn> }>
  }

  it("escribe todo con skipDuplicates (idempotente) y deja solo Wila como público", async () => {
    const palabras = [palabra({ culturalContext: "Animal - Ave" }), palabra({ nasaYuwe: "Yat", spanish: "Casa" })]
    const plan = planificarMigracion(palabras, [], BASE)
    const db = fakeDb()
    const creados = await aplicarPlan(db, plan, construirPublicadas(plan, palabras))

    for (const t of Object.values(db as unknown as Record<string, { createMany: ReturnType<typeof vi.fn> }>)) {
      for (const call of t.createMany.mock.calls) expect(call[0].skipDuplicates).toBe(true)
    }
    expect(creados).toMatchObject({ ficha: 2, glosa: 2, escritura: 2, version: 2, fichaPublicada: 2, tema: 2 })
    const territorios = db.territorio.createMany.mock.calls[0]![0].data as { id: string; publico: boolean }[]
    expect(territorios.filter((x) => x.publico).map((x) => x.id)).toEqual(["wila"])
    // Los temas padre se crean antes que los hijos.
    const llamadasTema = db.tema.createMany.mock.calls.map((c) => (c[0].data as { id: string }[]).map((x) => x.id))
    expect(llamadasTema).toEqual([["tema-animal"], ["tema-animal-ave"]])
    // Versión 1 en JSON puro (sin objetos Date).
    const version = (db.version.createMany.mock.calls[0]![0].data as { datos: { ficha: { creadoEn: unknown } } }[])[0]!
    expect(typeof version.datos.ficha.creadoEn).toBe("string")
  })
})
