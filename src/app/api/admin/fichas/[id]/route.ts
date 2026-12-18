import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { detalleFichaAdmin } from "@/lib/fichas/editar-escrituras"

/** GET /api/admin/fichas/[id] (editor/admin) → escrituras por territorio y sus audios. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireRole("editor")
  if (error) return error
  const { id } = await params
  const d = await detalleFichaAdmin(db, id)
  if (!d) return NextResponse.json({ message: "La palabra aún no tiene ficha" }, { status: 404 })
  return NextResponse.json(d)
}
