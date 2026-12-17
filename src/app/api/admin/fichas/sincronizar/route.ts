import { NextRequest, NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { sincronizarTodas } from "@/lib/fichas/sincronizar"

/**
 * POST /api/admin/fichas/sincronizar[?aplicar=1] (solo admin)
 * Revisa todas las palabras del panel frente a sus fichas: crea las fichas
 * que faltan (p. ej. palabras nuevas del panel) y corrige las diferencias.
 * Sin `aplicar` solo lista lo que haría.
 */
export async function POST(req: NextRequest) {
  const { session, error } = await requireRole("admin")
  if (error) return error
  const aplicar = req.nextUrl.searchParams.get("aplicar") === "1"
  try {
    const cambios = await sincronizarTodas(db, aplicar, session!.user.name || session!.user.email || undefined)
    return NextResponse.json({ aplicado: aplicar, total: cambios.length, cambios })
  } catch (e) {
    console.error("[fichas] sincronizar", e)
    return NextResponse.json({ message: "No se pudo sincronizar" }, { status: 500 })
  }
}
