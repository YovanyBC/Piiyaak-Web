import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { quitarSignificado } from "@/lib/fichas/significados"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"

/** DELETE → retira un significado (queda en el historial). */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireRole("editor")
  if (error) return error
  const u = session!.user
  try {
    await quitarSignificado(db, (await params).id, u.name || u.email || u.id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    throw e
  }
}
