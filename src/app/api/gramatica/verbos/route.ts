import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { verbosConClase } from "@/lib/gramatica/datos"

/** GET /api/gramatica/verbos — verbos con clase registrada (para el constructor). */
export async function GET() {
  const verbos = await verbosConClase(db).catch(() => [])
  return NextResponse.json({ verbos }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } })
}
