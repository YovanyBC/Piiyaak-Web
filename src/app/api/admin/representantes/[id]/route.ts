import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"

/**
 * PATCH /api/admin/representantes/[id]  Body: { terminar: true }
 * Termina un mandato (pone la fecha de fin en hoy). No se borra: queda el historial.
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireRole("admin")
  if (error) return error
  const { id } = await params
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
  if (b.terminar !== true) return NextResponse.json({ message: "Acción no válida" }, { status: 400 })
  const m = await db.miembroTerritorio.findUnique({ where: { id } })
  if (!m) return NextResponse.json({ message: "No existe" }, { status: 404 })
  const ahora = new Date()
  await db.miembroTerritorio.update({ where: { id }, data: { hasta: ahora } })
  await db.auditLog.create({
    data: {
      action: "UPDATE",
      entity: "MiembroTerritorio",
      entityId: id,
      changes: JSON.stringify({ hasta: { from: m.hasta, to: ahora } }),
      userId: session.user.id,
    },
  })
  return NextResponse.json({ ok: true })
}
