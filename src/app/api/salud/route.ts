import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"

/**
 * GET /api/salud — chequeo liviano para la tarea programada que mantiene la
 * app despierta (Hostinger la apaga tras 5 min sin visitas y la siguiente
 * visita espera el arranque). Toca la base para mantener viva la conexión.
 */
export async function GET() {
  const t = Date.now()
  let base = true
  try {
    await db.$queryRaw`SELECT 1`
  } catch {
    base = false
  }
  return NextResponse.json(
    { ok: base, ms: Date.now() - t },
    { status: base ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  )
}
