import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { guardarAporte } from "@/lib/fichas/encuentros"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"

/** PUT: guarda la respuesta de esta persona. Repetirla la corrige. No cambia la ficha. */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string; fichaId: string }> }) {
  const { session, error } = await requireAuth()
  if (error) return error
  const { id, fichaId } = await params
  try {
    return NextResponse.json({ aporte: await guardarAporte(db, session.user, id, fichaId, await req.json().catch(() => null)) })
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    throw e
  }
}
