import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { detalleSugerencia } from "@/lib/fichas/bandeja"
import { editarSugerencia, ErrorSugerencia, retirarPropia } from "@/lib/fichas/sugerencias"

type Ctx = { params: Promise<{ id: string }> }

const falla = (e: unknown, msg: string) => {
  if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
  console.error("[revision]", msg, e)
  return NextResponse.json({ message: msg }, { status: 500 })
}

/** GET: detalle con ficha, votos e historial de versiones. */
export async function GET(_req: Request, { params }: Ctx) {
  const { session, error } = await requireAuth()
  if (error) return error
  const { id } = await params
  const d = await detalleSugerencia(db, id, session.user.id)
  if (!d) return NextResponse.json({ message: "No existe" }, { status: 404 })
  return NextResponse.json(d)
}

/** PATCH: el autor corrige su sugerencia (los votos anteriores dejan de contar). */
export async function PATCH(req: Request, { params }: Ctx) {
  const { session, error } = await requireAuth()
  if (error) return error
  const { id } = await params
  try {
    const body = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
    const s = await editarSugerencia(db, id, session.user.id, body)
    return NextResponse.json({ id: s.id, version: s.version })
  } catch (e) {
    return falla(e, "No se pudo corregir la sugerencia")
  }
}

/** DELETE: el autor retira su propia sugerencia (queda en el historial). */
export async function DELETE(_req: Request, { params }: Ctx) {
  const { session, error } = await requireAuth()
  if (error) return error
  const { id } = await params
  try {
    await retirarPropia(db, id, session.user.id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    return falla(e, "No se pudo retirar la sugerencia")
  }
}
