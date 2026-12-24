import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { requireRole } from "@/lib/auth"
import { calcularResumen } from "@/lib/admin/resumen"

/** GET /api/admin/stats/resumen — resumen ampliado del panel. */
export async function GET() {
  const { error } = await requireRole("editor")
  if (error) return error
  try {
    return NextResponse.json(await calcularResumen(db))
  } catch (e) {
    console.error("Admin resumen error:", e)
    return NextResponse.json({ message: "Error interno del servidor" }, { status: 500 })
  }
}
