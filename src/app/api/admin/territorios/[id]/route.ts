import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { guardarIdentidad } from "@/lib/fichas/territorios"

/**
 * PATCH /api/admin/territorios/[id] (solo admin) — nombre en Nasa Yuwe,
 * nombre oficial, otros nombres, nota, municipio, departamento, descripción.
 * El nombre visible se recalcula solo. Queda en la bitácora.
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireRole("admin")
  if (error) return error
  const { id } = await params
  try {
    const r = await guardarIdentidad(db, id, await req.json().catch(() => null), session!.user.id)
    if (!r) return NextResponse.json({ message: "Territorio no encontrado" }, { status: 404 })
    return NextResponse.json({ id: r.id, nombre: r.nombre, corto: r.corto })
  } catch (e) {
    console.error("[territorios] editar", e)
    return NextResponse.json({ message: "No se pudo guardar" }, { status: 500 })
  }
}
