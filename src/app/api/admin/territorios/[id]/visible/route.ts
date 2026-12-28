import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"

/**
 * PATCH { publico: boolean } (solo admin) — muestra u oculta el territorio en
 * el sitio (selector del diccionario y lista de territorios). Sus formas y
 * datos no se tocan.
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireRole("admin")
  if (error) return error
  const { id } = await params
  const b = ((await req.json().catch(() => null)) ?? {}) as { publico?: unknown }
  if (typeof b.publico !== "boolean") return NextResponse.json({ message: "Falta publico" }, { status: 400 })
  const t = await db.territorio.update({ where: { id }, data: { publico: b.publico } }).catch(() => null)
  if (!t) return NextResponse.json({ message: "Territorio no encontrado" }, { status: 404 })
  await db.auditLog
    .create({ data: { action: "UPDATE", entity: "Territorio", entityId: id, userId: session!.user.id, changes: JSON.stringify({ publico: b.publico }) } })
    .catch(() => {})
  return NextResponse.json({ id, publico: t.publico })
}
