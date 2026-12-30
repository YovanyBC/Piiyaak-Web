import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { crearMorfema, ErrorGramatica, morfemasAdmin, type NuevoMorfema } from "@/lib/gramatica/datos"

/** GET — sufijos y prefijos para editarlos (editor/admin). */
export async function GET() {
  const { error } = await requireRole("editor")
  if (error) return error
  return NextResponse.json({ morfemas: await morfemasAdmin(db) })
}

/** POST { forma, formaCorta?, tipo?, grupo, significado, territorioId?, ejemplo? } — pieza nueva. */
export async function POST(req: Request) {
  const { session, error } = await requireRole("editor")
  if (error) return error
  const b = ((await req.json().catch(() => null)) ?? {}) as NuevoMorfema
  try {
    const m = await crearMorfema(db, b)
    await db.auditLog
      .create({ data: { action: "CREATE", entity: "Morfema", entityId: m.id, userId: session!.user.id, changes: JSON.stringify(b).slice(0, 2000) } })
      .catch(() => {})
    return NextResponse.json(m, { status: 201 })
  } catch (e) {
    if (e instanceof ErrorGramatica) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[gramatica] crear morfema", e)
    return NextResponse.json({ message: "No se pudo guardar" }, { status: 500 })
  }
}
