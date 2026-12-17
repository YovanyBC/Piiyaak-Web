import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { aplicarMigracion, MIGRACIONES_PENDIENTES } from "@/lib/fichas/aplicar-migracion"

/**
 * POST /api/admin/db/migrar-fichas (solo admin).
 *
 * Aplica en producción las migraciones del modelo por conceptos que Hostinger
 * no corre al publicar (tablas de fichas e identidad de territorios). Solo
 * agregan tablas o columnas: no modifican ni borran nada. Las ya aplicadas
 * se saltan.
 */
export async function POST() {
  const { error } = await requireRole("admin")
  if (error) return error
  try {
    const resultados: Record<string, unknown> = {}
    for (const m of MIGRACIONES_PENDIENTES) resultados[m.nombre] = await aplicarMigracion(db, m)
    return NextResponse.json(resultados)
  } catch (err) {
    console.error("Migraciones de fichas:", err)
    return NextResponse.json(
      { message: "Error al aplicar las migraciones", detalle: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    )
  }
}
