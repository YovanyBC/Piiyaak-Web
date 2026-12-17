import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { ErrorSugerencia, votar } from "@/lib/fichas/sugerencias"

/**
 * POST /api/revision/sugerencias/[id]/votos
 * Body: { decision: "APROBAR" | "PEDIR_CAMBIOS" | "RECHAZAR", comentario?, tallerId? }
 * Solo representantes con mandato vigente del territorio; el autor no vota.
 * Si con este voto se alcanza el 75 % con el mínimo de votos, se aplica
 * (y se sube la versión de contenido dentro de la misma transacción).
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireAuth()
  if (error) return error
  const { id } = await params
  const body = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
  const decision = body.decision
  if (decision !== "APROBAR" && decision !== "PEDIR_CAMBIOS" && decision !== "RECHAZAR")
    return NextResponse.json({ message: "Decisión no válida" }, { status: 400 })
  try {
    const r = await votar(db, {
      sugerenciaId: id,
      userId: session.user.id,
      responsable: session.user.name || session.user.email || session.user.id,
      decision,
      comentario: typeof body.comentario === "string" ? body.comentario.slice(0, 2000) : undefined,
      tallerId: typeof body.tallerId === "string" ? body.tallerId : undefined,
    })
    return NextResponse.json(r)
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[revision] votar", e)
    return NextResponse.json({ message: "No se pudo registrar el voto" }, { status: 500 })
  }
}
