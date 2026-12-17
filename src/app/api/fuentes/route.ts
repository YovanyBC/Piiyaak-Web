import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { fuentesPublicas } from "@/lib/fichas/fuentes"

/** GET /api/fuentes (público) → de dónde vienen las escrituras del diccionario. */
export async function GET() {
  try {
    return NextResponse.json(await fuentesPublicas(db))
  } catch (e) {
    console.error("[fuentes]", e)
    return NextResponse.json({ fuentes: [] }, { status: 500 })
  }
}
