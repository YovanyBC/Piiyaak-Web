import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { aplicarMigracionFichas } from "@/lib/fichas/aplicar-migracion"

/**
 * POST /api/admin/db/migrar-fichas (solo admin) — USO ÚNICO.
 *
 * Crea en la base de producción las tablas nuevas del modelo por conceptos
 * (migración 20261217000000_modelo_fichas). Solo agrega tablas: no modifica
 * ni borra nada existente. Si ya se aplicó, no hace nada.
 * Se puede retirar del código cuando la migración figure en producción.
 */
export async function POST() {
  const { error } = await requireRole("admin")
  if (error) return error
  try {
    const resultado = await aplicarMigracionFichas(db)
    return NextResponse.json(resultado)
  } catch (err) {
    console.error("Migración de tablas de fichas:", err)
    return NextResponse.json(
      { message: "Error al crear las tablas", detalle: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    )
  }
}
