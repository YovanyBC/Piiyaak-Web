import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { tablaFichas } from "@/lib/fichas/tabla-territorios"

export const dynamic = "force-dynamic"

/** GET /api/admin/fichas/tabla → todos los conceptos con sus formas por territorio. */
export async function GET() {
  const { error } = await requireRole("editor")
  if (error) return error
  try {
    return NextResponse.json({ filas: await tablaFichas(db) })
  } catch (e) {
    console.error("[fichas] tabla", e)
    return NextResponse.json({ message: "No se pudo cargar la tabla" }, { status: 500 })
  }
}
