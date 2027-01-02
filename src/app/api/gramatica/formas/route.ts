import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { conjugacionesDeFicha, formasDeFicha } from "@/lib/gramatica/datos"

/** GET /api/gramatica/formas?ficha=ID&territorio= — formas registradas visibles de una ficha y las conjugaciones que arman las reglas. */
export async function GET(req: NextRequest) {
  const ficha = req.nextUrl.searchParams.get("ficha")
  if (!ficha) return NextResponse.json({ formas: [] })
  const territorio = req.nextUrl.searchParams.get("territorio") || "wila"
  const [formas, c] = await Promise.all([formasDeFicha(db, ficha).catch(() => []), conjugacionesDeFicha(db, ficha, territorio).catch(() => null)])
  return NextResponse.json({ formas, conjugaciones: c?.grupos ?? [], territorioId: c?.territorioId ?? "wila", piezas: c?.piezas ?? {}, agente: c?.agente ?? null, vieneDe: c?.vieneDe ?? null, nombre: c?.nombre ?? [], partes: c?.partes ?? null }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } })
}
