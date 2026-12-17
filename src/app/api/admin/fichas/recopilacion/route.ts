import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { aplicarRecopilacion, planificarRecopilacion } from "@/lib/fichas/recopilacion"

/**
 * POST /api/admin/fichas/recopilacion (solo admin)
 * Body: { territorioId, texto, fuenteId?, aplicar?, asignaciones? }
 * `asignaciones` = { númeroDeLínea: fichaId } para las líneas en que la persona
 * escogió la ficha en el desplegable.
 * Sin `aplicar` solo muestra qué haría. Las formas quedan «según la fuente»
 * (pendientes de validación comunitaria), nunca como validadas.
 */
export async function POST(req: Request) {
  const { session, error } = await requireRole("admin")
  if (error) return error
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
  const territorioId = typeof b.territorioId === "string" ? b.territorioId : ""
  const texto = typeof b.texto === "string" ? b.texto.slice(0, 100_000) : ""
  const asignaciones: Record<number, string> = {}
  if (b.asignaciones && typeof b.asignaciones === "object")
    for (const [k, v] of Object.entries(b.asignaciones as Record<string, unknown>)) if (typeof v === "string" && v) asignaciones[Number(k)] = v
  const fuenteId = typeof b.fuenteId === "string" && b.fuenteId ? b.fuenteId : "fuente-s02"
  if (!territorioId || !texto.trim()) return NextResponse.json({ message: "Faltan el territorio o las palabras" }, { status: 400 })
  const [terr, fuente] = await Promise.all([
    db.territorio.findUnique({ where: { id: territorioId }, select: { id: true } }),
    db.fuente.findUnique({ where: { id: fuenteId }, select: { id: true } }),
  ])
  if (!terr) return NextResponse.json({ message: "Territorio desconocido" }, { status: 400 })
  if (!fuente) return NextResponse.json({ message: "La fuente no existe todavía" }, { status: 400 })
  try {
    if (b.aplicar !== true) return NextResponse.json({ plan: await planificarRecopilacion(db, territorioId, texto, asignaciones), agregadas: 0 })
    const u = session!.user
    const r = await aplicarRecopilacion(db, { territorioId, fuenteId, texto, asignaciones, userId: u.id, responsable: u.name || u.email || u.id })
    return NextResponse.json(r)
  } catch (e) {
    console.error("[recopilacion]", e)
    return NextResponse.json({ message: "No se pudo cargar la recopilación" }, { status: 500 })
  }
}
