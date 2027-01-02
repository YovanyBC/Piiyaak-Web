import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { DECISIONES } from "@/lib/fichas/recopilaciones"

/** PATCH { decision?, nota? } — lo que decide el equipo sobre una palabra. No cambia ninguna ficha. */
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
  const r = await db.entradaRecopilada.updateMany({ where: { id }, data })
  return r.count ? NextResponse.json({ ok: true }) : NextResponse.json({ message: "No existe" }, { status: 404 })
}
