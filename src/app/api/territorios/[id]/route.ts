import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { detalleTerritorio } from "@/lib/fichas/territorios"

/** GET /api/territorios/[id] (público) → identidad, avance, palabras y talleres. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const d = await detalleTerritorio(db, id)
    if (!d) return NextResponse.json({ message: "Territorio no encontrado" }, { status: 404 })
    return NextResponse.json(d)
  } catch (e) {
    console.error("[territorio]", e)
    return NextResponse.json({ message: "Error interno del servidor" }, { status: 500 })
  }
}
