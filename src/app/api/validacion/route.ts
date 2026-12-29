import { NextRequest, NextResponse } from "next/server"
import { getAuthSession, requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"
import { estadoValidacion, votarValidacion } from "@/lib/fichas/validacion"
import type { DecisionVoto } from "@/lib/fichas/votacion"

/** GET ?escritura=ID — cómo va la validación de esa forma y si quien mira puede votar. */
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("escritura")
  if (!id) return NextResponse.json({ message: "Falta la escritura" }, { status: 400 })
  const session = await getAuthSession().catch(() => null)
  try {
    return NextResponse.json(await estadoValidacion(db, id, (session?.user as { id?: string } | undefined)?.id ?? null), { headers: { "Cache-Control": "no-store" } })
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    return NextResponse.json({ message: "Error interno" }, { status: 500 })
  }
}

/** POST { escrituraId, decision: APROBAR | PEDIR_CAMBIOS, comentario? } — vota un representante del territorio. */
export async function POST(req: NextRequest) {
  const { session, error } = await requireAuth()
  if (error) return error
  const b = ((await req.json().catch(() => null)) ?? {}) as { escrituraId?: string; decision?: string; comentario?: string }
  if (!b.escrituraId || !["APROBAR", "PEDIR_CAMBIOS"].includes(b.decision ?? ""))
    return NextResponse.json({ message: "Datos incompletos" }, { status: 400 })
  try {
    const r = await votarValidacion(db, {
      escrituraId: b.escrituraId,
      userId: session.user.id,
      responsable: session.user.name || session.user.email || session.user.id,
      decision: b.decision as DecisionVoto,
      comentario: b.comentario,
    })
    return NextResponse.json(r)
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[validacion]", e)
    return NextResponse.json({ message: "No se pudo registrar el voto" }, { status: 500 })
  }
}
