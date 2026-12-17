import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"
import { guardarFicha, type NotasFicha } from "@/lib/fichas/talleres"

/**
 * PATCH /api/revision/talleres/[id]/fichas/[fichaId]
 * Guarda lo hablado (historia, escritura acordada, preguntas) y el resultado.
 * Con CONSENSO crea la sugerencia que los representantes confirman votando.
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; fichaId: string }> }) {
  const { session, error } = await requireAuth()
  if (error) return error
  const { id, fichaId } = await params
  try {
    const b = ((await req.json().catch(() => null)) ?? {}) as NotasFicha
    const r = await guardarFicha(db, session.user, id, fichaId, b)
    return NextResponse.json({ ok: true, sugerenciaId: r.sugerenciaId, resultado: r.resultado })
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[talleres] ficha", e)
    return NextResponse.json({ message: "No se pudo guardar" }, { status: 500 })
  }
}
