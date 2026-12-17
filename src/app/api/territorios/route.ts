import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { listarTerritorios } from "@/lib/fichas/territorios"

/** GET /api/territorios (público) → territorios con sus nombres y su avance. */
export async function GET() {
  try {
    return NextResponse.json({ territorios: await listarTerritorios(db) })
  } catch (e) {
    console.error("[territorios]", e)
    return NextResponse.json({ territorios: [] }, { status: 500 })
  }
}
