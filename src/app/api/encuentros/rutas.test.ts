import { beforeEach, describe, expect, it, vi } from "vitest"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"

const e = vi.hoisted(() => ({ encuentrosAbiertos: vi.fn(), encuentroParaParticipar: vi.fn(), guardarAporte: vi.fn(), respuestas: vi.fn(), ajustarEncuentro: vi.fn(), siguienteEncuentro: vi.fn() }))
const auth = vi.hoisted(() => ({ requireAuth: vi.fn() }))
vi.mock("@/lib/fichas/encuentros", () => e)
vi.mock("@/lib/auth", () => auth)
vi.mock("@/lib/db", () => ({ db: {} }))

import { GET as abiertos } from "./route"
import { GET as ver } from "./[id]/route"
import { PUT } from "./[id]/fichas/[fichaId]/route"
import { GET, PATCH, POST } from "../revision/talleres/[id]/respuestas/route"

const ctx = { params: Promise.resolve({ id: "t", fichaId: "f" }) }
const pide = (b: unknown) => new Request("http://x", { method: "POST", body: JSON.stringify(b) })
beforeEach(() => auth.requireAuth.mockResolvedValue({ session: { user: { id: "u" } }, error: null }))

describe("rutas de los encuentros", () => {
  it("responden y traducen los errores", async () => {
    e.encuentrosAbiertos.mockResolvedValue([])
    expect(await (await abiertos()).json()).toEqual({ encuentros: [] })
    e.encuentroParaParticipar.mockResolvedValueOnce({ id: "t" }).mockRejectedValueOnce(new ErrorSugerencia("No está abierto", 403))
    expect((await ver(pide({}), ctx)).status).toBe(200)
    expect((await ver(pide({}), ctx)).status).toBe(403)
    e.guardarAporte.mockResolvedValueOnce(null).mockRejectedValueOnce(new ErrorSugerencia("Cerrado", 409))
    expect((await PUT(pide({ nasa: "BIEN" }), ctx)).status).toBe(200)
    expect((await PUT(pide({ nasa: "BIEN" }), ctx)).status).toBe(409)
    e.respuestas.mockResolvedValueOnce({ fichas: [] })
    expect((await GET(pide({}), ctx)).status).toBe(200)
    e.ajustarEncuentro.mockResolvedValueOnce(undefined)
    expect((await PATCH(pide({ abierto: true }), ctx)).status).toBe(200)
    e.siguienteEncuentro.mockResolvedValueOnce({ id: "n", fichas: 2 }).mockRejectedValueOnce(new ErrorSugerencia("Ya está", 409))
    expect((await POST(pide({ fecha: "2027-02-01" }), ctx)).status).toBe(201)
    expect((await POST(pide({}), ctx)).status).toBe(409)
  })
  it("sin sesión no dejan ver ni responder", async () => {
    auth.requireAuth.mockResolvedValue({ session: null, error: new Response(null, { status: 401 }) })
    for (const r of [ver(pide({}), ctx), PUT(pide({}), ctx), GET(pide({}), ctx), PATCH(pide({}), ctx), POST(pide({}), ctx)]) expect((await r).status).toBe(401)
  })
})
