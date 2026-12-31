import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { conjugacionesDeFicha, formasDeFicha } from "@/lib/gramatica/datos"

/** GET /api/gramatica/formas?ficha=ID — formas registradas visibles de una ficha y las conjugaciones que arman las reglas. */
export async function GET(req: NextRequest) {
  const ficha = req.nextUrl.searchParams.get("ficha")
  if (!ficha) return NextResponse.json({ formas: [] })
  const [formas, conjugaciones] = await Promise.all([formasDeFicha(db, ficha).catch(() => []), conjugacionesDeFicha(db, ficha).catch(() => [])])
  return NextResponse.json({ formas, conjugaciones }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } })
}
