import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { aprobarPropuesta } from "@/lib/fichas/recopilaciones"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"

/** POST — aprueba una propuesta y crea su ficha (solo admin). */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireRole("admin")
  if (error) return error
  const u = session!.user
  try {
    return NextResponse.json(await aprobarPropuesta(db, (await params).id, { id: u.id, nombre: u.name || u.email || u.id }))
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[propuestas] aprobar", e)
    return NextResponse.json({ message: "No se pudo crear la ficha" }, { status: 500 })
  }
}
