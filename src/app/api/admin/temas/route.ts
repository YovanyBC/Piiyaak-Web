import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { temaId } from "@/lib/fichas/clasificacion"
import { slugify } from "@/lib/nasa-yuwe/normaliza"

/**
 * POST { nombre, padreId? } — agrega un tema nuevo (o devuelve el que ya existe).
 * Solo agrega: no toca los temas ni las asignaciones que hay.
 */
export async function POST(req: Request) {
  const { session, error } = await requireRole("admin")
  if (error) return error
  const b = ((await req.json().catch(() => null)) ?? {}) as { nombre?: unknown; padreId?: unknown }
  const nombre = typeof b.nombre === "string" ? b.nombre.trim().replace(/\s+/g, " ").slice(0, 80) : ""
  if (!nombre || !slugify(nombre)) return NextResponse.json({ message: "Escribe el nombre del tema" }, { status: 400 })
  const padreId = typeof b.padreId === "string" && b.padreId ? b.padreId : null
  const padre = padreId ? await db.tema.findUnique({ where: { id: padreId }, select: { id: true, nombre: true, padreId: true } }) : null
  if (padreId && !padre) return NextResponse.json({ message: "El tema principal no existe" }, { status: 404 })
  if (padre?.padreId) return NextResponse.json({ message: "Solo hay dos niveles de temas" }, { status: 400 })
  const id = temaId(padre ? [padre.nombre, nombre] : [nombre])
  const ya = await db.tema.findUnique({ where: { id }, select: { id: true, nombre: true } })
  if (ya) return NextResponse.json(ya)
  const slug = padre ? `${slugify(padre.nombre)}--${slugify(nombre)}` : slugify(nombre)
  const t = await db.tema.create({ data: { id, nombre, slug, padreId }, select: { id: true, nombre: true } })
  await db.auditLog
    .create({ data: { action: "CREATE", entity: "Tema", entityId: t.id, userId: session!.user.id, changes: JSON.stringify({ nombre, padreId }) } })
    .catch(() => {})
  return NextResponse.json(t, { status: 201 })
}
