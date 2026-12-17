import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"

/**
 * POST /api/revision/colaborar { territorioId, acepto: true }
 *   La persona se ofrece como colaboradora de un territorio: podrá proponer
 *   cambios y fichas (nunca publicarlos sola). Acepta ser responsable de lo
 *   que envía y tener derecho a compartirlo.
 * DELETE /api/revision/colaborar → deja de colaborar (queda el historial).
 */
export async function POST(req: Request) {
  const { session, error } = await requireAuth()
  if (error) return error
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
  const territorioId = typeof b.territorioId === "string" ? b.territorioId : ""
  if (b.acepto !== true) return NextResponse.json({ message: "Debes aceptar el compromiso del colaborador" }, { status: 400 })
  if (!territorioId || territorioId === "nd" || !(await db.territorio.findUnique({ where: { id: territorioId }, select: { id: true } })))
    return NextResponse.json({ message: "Escoge tu territorio" }, { status: 400 })
  const ahora = new Date()
  const ya = await db.miembroTerritorio.findFirst({
    where: { userId: session.user.id, territorioId, rol: "COLABORADOR", OR: [{ hasta: null }, { hasta: { gt: ahora } }] },
  })
  if (ya) return NextResponse.json({ ok: true, ya: true })
  const m = await db.miembroTerritorio.create({
    data: { userId: session.user.id, territorioId, rol: "COLABORADOR", elegidoPor: "Se ofreció en la plataforma", desde: ahora },
  })
  await db.auditLog.create({
    data: {
      action: "CREATE",
      entity: "MiembroTerritorio",
      entityId: m.id,
      changes: JSON.stringify({ rol: "COLABORADOR", territorioId, compromiso: "aceptado" }),
      userId: session.user.id,
    },
  })
  return NextResponse.json({ ok: true }, { status: 201 })
}

export async function DELETE() {
  const { session, error } = await requireAuth()
  if (error) return error
  const ahora = new Date()
  const r = await db.miembroTerritorio.updateMany({
    where: { userId: session.user.id, rol: "COLABORADOR", OR: [{ hasta: null }, { hasta: { gt: ahora } }] },
    data: { hasta: ahora },
  })
  return NextResponse.json({ ok: true, terminados: r.count })
}
