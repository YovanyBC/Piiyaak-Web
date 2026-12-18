import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { detalleFichaAdmin, guardarTemas } from "@/lib/fichas/editar-escrituras"

/** GET /api/admin/fichas/[id] (editor/admin) → escrituras por territorio y sus audios. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireRole("editor")
  if (error) return error
  const { id } = await params
  const d = await detalleFichaAdmin(db, id)
  if (!d) return NextResponse.json({ message: "La palabra aún no tiene ficha" }, { status: 404 })
  return NextResponse.json(d)
}

/** PATCH /api/admin/fichas/[id] { temas: string[] } → reemplaza los temas de la ficha. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireRole("editor")
  if (error) return error
  const { id } = await params
  const b = ((await req.json().catch(() => null)) ?? {}) as { temas?: unknown }
  if (!Array.isArray(b.temas)) return NextResponse.json({ message: "Faltan los temas" }, { status: 400 })
  const u = session!.user
  const n = await guardarTemas(db, id, b.temas.filter((t): t is string => typeof t === "string").slice(0, 20), u.name || u.email || u.id)
  return NextResponse.json({ temas: n })
}
