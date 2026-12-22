import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { migrarReferencias } from "@/lib/fichas/obras"

/**
 * POST { aplicar?: boolean }: agrupa las referencias escritas a mano de S02
 * en obras del catálogo. Sin aplicar, solo devuelve el plan. Solo admin.
 */
export async function POST(req: Request) {
  const { error } = await requireRole("admin")
  if (error) return error
  const b = (await req.json().catch(() => ({}))) as { aplicar?: boolean }
  return NextResponse.json(await migrarReferencias(db, b.aplicar === true))
}
