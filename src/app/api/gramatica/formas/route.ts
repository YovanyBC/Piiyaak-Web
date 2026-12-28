import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { formasDeFicha } from "@/lib/gramatica/datos"

/** GET /api/gramatica/formas?ficha=ID — formas registradas visibles de una ficha. */
export async function GET(req: NextRequest) {
  const ficha = req.nextUrl.searchParams.get("ficha")
  if (!ficha) return NextResponse.json({ formas: [] })
  const formas = await formasDeFicha(db, ficha).catch(() => [])
  return NextResponse.json({ formas }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } })
}
