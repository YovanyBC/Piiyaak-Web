import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"

/** GET /api/revision/fichas?q=… → buscar fichas (para armar la agenda de un taller). */
export async function GET(req: NextRequest) {
  const { error } = await requireAuth()
  if (error) return error
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 60)
  if (q.length < 2) return NextResponse.json({ fichas: [] })
  const words = await db.dictionaryWord.findMany({
    where: { status: { not: "ARCHIVED" }, OR: [{ spanish: { contains: q } }, { nasaYuwe: { contains: q } }] },
    select: { id: true, spanish: true, nasaYuwe: true },
    take: 15,
  })
  return NextResponse.json({ fichas: words })
}
