import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { editarObra, validarObra } from "@/lib/fichas/obras"

/** PATCH: edita los datos de una obra del catálogo. Solo admin. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireRole("admin")
  if (error) return error
  const v = validarObra(await req.json().catch(() => ({})))
  if (!v.ok) return NextResponse.json({ message: v.error }, { status: 400 })
  const o = await editarObra(db, (await params).id, v.datos)
  if (!o) return NextResponse.json({ message: "Obra no encontrada" }, { status: 404 })
  return NextResponse.json({ ok: true })
}
