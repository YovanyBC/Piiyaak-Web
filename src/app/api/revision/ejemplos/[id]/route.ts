import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"
import type { DecisionVoto } from "@/lib/fichas/votacion"
import { sugerirCambioEjemplo, votarEjemplo } from "@/lib/ejemplos/revision"

/**
 * POST { accion: "votar", decision: APROBAR | PEDIR_CAMBIOS | RECHAZAR, comentario?, sugerenciaId? }
 *   — un representante vota («Está bien» = APROBAR sin sugerenciaId).
 * POST { accion: "sugerir", lenta?, rapida?, es?, comentario? } — un colaborador propone un cambio.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireAuth()
  if (error) return error
  const { allowed, retryAfterMs } = checkRateLimit(`rev-ejemplo:${session.user.id}`, 30, 60_000)
  if (!allowed) return rateLimitResponse(retryAfterMs)
  const { id } = await params
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
  try {
    if (b.accion === "votar") {
      if (!["APROBAR", "PEDIR_CAMBIOS", "RECHAZAR"].includes(String(b.decision))) return NextResponse.json({ message: "Decisión no válida" }, { status: 400 })
      const r = await votarEjemplo(db, {
        ejemploId: id,
        userId: session.user.id,
        responsable: session.user.name || session.user.email || session.user.id,
        decision: b.decision as DecisionVoto,
        comentario: typeof b.comentario === "string" ? b.comentario : undefined,
        sugerenciaId: typeof b.sugerenciaId === "string" ? b.sugerenciaId : undefined,
      })
      return NextResponse.json(r)
    }
    if (b.accion === "sugerir") {
      const s = await sugerirCambioEjemplo(db, { ejemploId: id, user: session.user, lenta: b.lenta, rapida: b.rapida, es: b.es, comentario: b.comentario })
      return NextResponse.json(s, { status: 201 })
    }
    return NextResponse.json({ message: "Acción no válida" }, { status: 400 })
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[revision/ejemplos]", e)
    return NextResponse.json({ message: "No se pudo guardar" }, { status: 500 })
  }
}
