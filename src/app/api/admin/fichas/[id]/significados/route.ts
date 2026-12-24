import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { agregarSignificado, listarSignificados } from "@/lib/fichas/significados"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"

/** GET → otros significados en español de la ficha. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireRole("editor")
  if (error) return error
  return NextResponse.json({ significados: await listarSignificados(db, (await params).id) })
}

/** POST { texto, nota? } → agrega un significado (sin validar). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireRole("editor")
  if (error) return error
  const u = session!.user
  try {
    const g = await agregarSignificado(db, (await params).id, await req.json().catch(() => null), u.name || u.email || u.id)
    return NextResponse.json({ id: g.id }, { status: 201 })
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    throw e
  }
}
