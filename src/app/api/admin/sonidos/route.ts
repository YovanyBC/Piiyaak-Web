import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { sonidosConEjemplos } from "@/lib/sonidos-db"

/** GET — los sonidos del alfabeto con su audio y su ejemplo (panel). */
export async function GET() {
  const { error } = await requireRole("editor")
  if (error) return error
  return NextResponse.json({ sonidos: await sonidosConEjemplos() })
}
