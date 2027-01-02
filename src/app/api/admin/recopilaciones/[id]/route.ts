import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { cambiosDePropuesta, DECISIONES, PROPUESTAS } from "@/lib/fichas/recopilaciones"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"

/** PATCH { decision?, nota? } y, en las propuestas, { forma?, espanol?, categoria?, fotoUrl? }. No cambia ninguna ficha. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireRole("editor")
  if (error) return error
  const { id } = await params
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
  const data: { decision?: string | null; nota?: string | null; revisadaPor: string } = { revisadaPor: session!.user.id }
  if ("decision" in b) {
    if (b.decision !== null && !(DECISIONES as readonly unknown[]).includes(b.decision)) return NextResponse.json({ message: "Decisión no válida" }, { status: 400 })
    data.decision = b.decision as string | null
  }
  if ("nota" in b) data.nota = typeof b.nota === "string" ? b.nota.trim().slice(0, 2000) || null : null
  if ("forma" in b || "espanol" in b || "categoria" in b || "fotoUrl" in b) {
    try {
      const r = await db.entradaRecopilada.updateMany({ where: { id, recopilacion: PROPUESTAS, fichaId: null }, data: { ...data, ...cambiosDePropuesta(b) } })
      return r.count ? NextResponse.json({ ok: true }) : NextResponse.json({ message: "Esta palabra ya no se puede corregir aquí" }, { status: 409 })
    } catch (e) {
      if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
      throw e
    }
  }
  const r = await db.entradaRecopilada.updateMany({ where: { id, fichaId: null }, data })
  return r.count ? NextResponse.json({ ok: true }) : NextResponse.json({ message: "No existe" }, { status: 404 })
}
