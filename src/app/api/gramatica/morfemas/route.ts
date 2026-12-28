import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { morfemasPublicos } from "@/lib/gramatica/datos"

/** GET /api/gramatica/morfemas — sufijos y prefijos, por grupo. */
export async function GET() {
  const grupos = await morfemasPublicos(db).catch(() => [])
  return NextResponse.json({ grupos }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } })
}
