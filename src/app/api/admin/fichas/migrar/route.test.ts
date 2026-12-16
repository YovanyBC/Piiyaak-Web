import { vi, describe, it, expect, beforeEach } from "vitest"

vi.mock("@/lib/auth", () => ({ requireRole: vi.fn() }))
vi.mock("@/lib/db", () => {
  const cm = () => ({ createMany: vi.fn(async ({ data }: { data: unknown[] }) => ({ count: data.length })) })
  return {
    db: {
      dictionaryWord: { findMany: vi.fn() },
      mediaAsset: { findMany: vi.fn() },
      territorio: cm(), territorioCercano: cm(), fuente: cm(), categoriaGramatical: cm(), tema: cm(),
      ficha: cm(), fichaTema: cm(), glosa: cm(), escritura: cm(), audio: cm(), ilustracion: cm(),
      version: cm(), fichaPublicada: cm(),
    },
  }
})

import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { POST } from "./route"

const palabras = [
  { id: "w1", spanish: "Frijol", nasaYuwe: "Us", category: "sustantivo", culturalContext: null, examples: null, audioUrl: null, illustrationUrl: null, status: "PUBLISHED", createdAt: new Date(2026, 0, 1) },
  { id: "w2", spanish: "Entregar", nasaYuwe: "Us", category: "verbo", culturalContext: null, examples: null, audioUrl: null, illustrationUrl: null, status: "PUBLISHED", createdAt: new Date(2026, 0, 2) },
]

const req = (q = "") => new Request(`http://localhost/api/admin/fichas/migrar${q}`, { method: "POST" })

describe("POST /api/admin/fichas/migrar", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(requireRole).mockResolvedValue({ session: { user: { id: "a", role: "admin" } } as never, error: null })
    vi.mocked(db.dictionaryWord.findMany).mockResolvedValue(palabras as never)
    vi.mocked(db.mediaAsset.findMany).mockResolvedValue([] as never)
  })

  it("exige rol admin", async () => {
    vi.mocked(requireRole).mockResolvedValue({ session: null, error: Response.json({}, { status: 403 }) as never })
    const res = await POST(req())
    expect(res.status).toBe(403)
    expect(requireRole).toHaveBeenCalledWith("admin")
  })

  it("por defecto es un ensayo: no escribe nada y devuelve los casos", async () => {
    const res = await POST(req())
    const body = await res.json()
    expect(body.modo).toBe("ensayo")
    expect(body.resumen).toMatchObject({ fichas: 2, publicadas: 2 })
    expect(body.casos.map((c: { tipo: string }) => c.tipo)).toEqual(["MISMA_ESCRITURA"])
    expect(vi.mocked((db as never as { ficha: { createMany: () => void } }).ficha.createMany)).not.toHaveBeenCalled()
  })

  it("con ?aplicar=1 escribe las filas nuevas", async () => {
    const res = await POST(req("?aplicar=1"))
    const body = await res.json()
    expect(body.modo).toBe("aplicado")
    expect(body.creados).toMatchObject({ ficha: 2, glosa: 2, escritura: 2 })
  })
})
