import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { asegurarFuentes } from "@/lib/fichas/fuentes"

/** GET: lista de fuentes. POST: crea o actualiza las fuentes de PIIYAAK (S01, S02). Solo admin. */
export async function GET() {
  const { error } = await requireRole("admin")
  if (error) return error
  const fuentes = await db.fuente.findMany({ orderBy: { codigo: "asc" } })
  return NextResponse.json({ fuentes })
}

export async function POST() {
  const { error } = await requireRole("admin")
  if (error) return error
  return NextResponse.json({ fuentes: await asegurarFuentes(db) })
}
