import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { ajustarEncuentro, respuestas, siguienteEncuentro } from "@/lib/fichas/encuentros"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"

type Ctx = { params: Promise<{ id: string }> }
const fallo = (e: unknown) => {
  if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
  throw e
}

/** Solo quien organiza. GET: respuestas. */
export async function GET(_req: Request, { params }: Ctx) {
  const { session, error } = await requireAuth()
  if (error) return error
  return respuestas(db, session.user, (await params).id).then((r) => NextResponse.json(r), fallo)
}

/** PATCH { abierto } · { titulo } · { fichaId, resumenContexto } */
export async function PATCH(req: Request, { params }: Ctx) {
  const { session, error } = await requireAuth()
  if (error) return error
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
  return ajustarEncuentro(db, session.user, (await params).id, b).then(() => NextResponse.json({ ok: true }), fallo)
}

/** POST { fecha, lugar? }: crea el siguiente encuentro con lo pendiente. */
export async function POST(req: Request, { params }: Ctx) {
  const { session, error } = await requireAuth()
  if (error) return error
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
  return siguienteEncuentro(db, session.user, (await params).id, { fecha: String(b.fecha ?? ""), lugar: typeof b.lugar === "string" ? b.lugar : undefined }).then(
    (r) => NextResponse.json(r, { status: 201 }),
    fallo
  )
}
