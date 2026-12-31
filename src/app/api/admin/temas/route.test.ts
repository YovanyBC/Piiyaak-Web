import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth", () => ({ requireRole: vi.fn(async () => ({ session: { user: { id: "u" } }, error: null })) }))
vi.mock("@/lib/db", () => ({
  db: { tema: { findUnique: vi.fn(), create: vi.fn(async (a: { data: object }) => a.data) }, auditLog: { create: vi.fn(async () => ({})) } },
}))

import { db } from "@/lib/db"
import { POST } from "./route"

const pedir = (b: unknown) => POST(new Request("http://x/api/admin/temas", { method: "POST", body: JSON.stringify(b) }))
const buscar = vi.mocked(db.tema.findUnique) as unknown as ReturnType<typeof vi.fn>

describe("POST /api/admin/temas", () => {
  beforeEach(() => buscar.mockReset())
  it("agrega un tema dentro de otro, con el mismo id que usa el árbol", async () => {
    buscar.mockResolvedValueOnce({ id: "tema-animales", nombre: "Animales", padreId: null }).mockResolvedValueOnce(null)
    const r = await pedir({ nombre: "Animales de agua", padreId: "tema-animales" })
    expect(r.status).toBe(201)
    expect(await r.json()).toMatchObject({ id: "tema-animales--animales-de-agua", slug: "animales--animales-de-agua", padreId: "tema-animales" })
  })
  it("si ya existe, lo devuelve; y valida nombre, padre y niveles", async () => {
    buscar.mockResolvedValueOnce({ id: "tema-colores", nombre: "Colores" })
    expect((await pedir({ nombre: "Colores" })).status).toBe(200)
    expect((await pedir({ nombre: " " })).status).toBe(400)
    buscar.mockResolvedValueOnce(null)
    expect((await pedir({ nombre: "X", padreId: "no" })).status).toBe(404)
    buscar.mockResolvedValueOnce({ id: "h", nombre: "Aves", padreId: "tema-animales" })
    expect((await pedir({ nombre: "X", padreId: "h" })).status).toBe(400)
  })
})
