import { NextResponse } from "next/server"
import { RELATOS } from "@/lib/relatos"

/**
 * GET /api/relatos (público) → los relatos con su texto, audio e imágenes.
 * Las rutas de medios son relativas al sitio (la app las vuelve absolutas).
 */
export function GET() {
  return NextResponse.json({ relatos: RELATOS })
}
