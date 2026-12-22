import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { crearObra, listarObras, validarObra } from "@/lib/fichas/obras"

/** GET: catálogo de obras. POST: registra una obra (S02-xx). Solo admin. */
export async function GET() {
  const { error } = await requireRole("admin")
  if (error) return error
  return NextResponse.json({ obras: await listarObras(db) })
}

export async function POST(req: Request) {
  const { error } = await requireRole("admin")
  if (error) return error
  const v = validarObra(await req.json().catch(() => ({})))
  if (!v.ok) return NextResponse.json({ message: v.error }, { status: 400 })
  const o = await crearObra(db, v.datos)
  return NextResponse.json({ obra: { id: o.id, codigo: o.codigo } }, { status: 201 })
}
