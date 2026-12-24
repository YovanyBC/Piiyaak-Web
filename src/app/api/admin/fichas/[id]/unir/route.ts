import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { unirFichas } from "@/lib/fichas/significados"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"

/** POST { origenId } → une la ficha origen dentro de esta (solo admin). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireRole("admin")
  if (error) return error
  const b = ((await req.json().catch(() => null)) ?? {}) as { origenId?: unknown }
  if (typeof b.origenId !== "string" || !b.origenId) return NextResponse.json({ message: "Falta la ficha a unir" }, { status: 400 })
  const u = session!.user
  try {
    return NextResponse.json(await unirFichas(db, (await params).id, b.origenId, u.name || u.email || u.id))
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    throw e
  }
}
