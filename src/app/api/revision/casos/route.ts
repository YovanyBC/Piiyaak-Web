import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { casosActuales } from "@/lib/fichas/casos"

/** GET /api/revision/casos → casos dudosos que la comunidad debe resolver. */
export async function GET() {
  const { error } = await requireAuth()
  if (error) return error
  return NextResponse.json({ casos: await casosActuales(db) })
}
