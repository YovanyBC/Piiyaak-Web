import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { arbolTemas } from "@/lib/fichas/temas-publicos"

/** GET /api/dictionary/temas → temas con cuántas palabras tiene cada uno. */
export async function GET() {
  try {
    return NextResponse.json({ temas: await arbolTemas(db) })
  } catch (e) {
    console.error("[temas]", e)
    return NextResponse.json({ temas: [] }, { status: 500 })
  }
}
