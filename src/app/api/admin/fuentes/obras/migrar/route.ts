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
  const b = (await req.json().catch(() => ({}))) as { aplicar?: boolean; unir?: unknown }
  const unir =
    b.unir && typeof b.unir === "object"
      ? Object.fromEntries(Object.entries(b.unir as Record<string, unknown>).filter(([, v]) => typeof v === "string")) as Record<string, string>
      : {}
  return NextResponse.json(await migrarReferencias(db, b.aplicar === true, unir))
}
