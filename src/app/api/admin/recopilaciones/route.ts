import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { guardarFilas, listarRecopilacion, RECOPILACIONES } from "@/lib/fichas/recopilaciones"

/** GET ?r=kwesx-yuwe — palabras por revisar, comparadas con las fichas (editor/admin). */
export async function GET(req: Request) {
  const { error } = await requireRole("editor")
  if (error) return error
  const r = new URL(req.url).searchParams.get("r") ?? RECOPILACIONES[0].id
  if (!RECOPILACIONES.some((x) => x.id === r)) return NextResponse.json({ message: "No existe esa recopilación" }, { status: 404 })
  return NextResponse.json({ recopilaciones: RECOPILACIONES, entradas: await listarRecopilacion(db, r) }, { headers: { "Cache-Control": "no-store" } })
}

/** POST { recopilacion, filas } — carga o corrige filas (solo admin). */
export async function POST(req: Request) {
  const { session, error } = await requireRole("admin")
  if (error) return error
  const b = ((await req.json().catch(() => null)) ?? {}) as { recopilacion?: unknown; filas?: unknown }
  const n = await guardarFilas(db, String(b.recopilacion ?? ""), b.filas)
  if (n === null) return NextResponse.json({ message: "No existe esa recopilación" }, { status: 404 })
  await db.auditLog
    .create({ data: { action: "IMPORT", entity: "EntradaRecopilada", entityId: String(b.recopilacion), userId: session!.user.id, changes: JSON.stringify({ filas: n }) } })
    .catch(() => {})
  return NextResponse.json({ guardadas: n })
}
