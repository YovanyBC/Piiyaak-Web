import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { listarTerritorios } from "@/lib/fichas/territorios"
import { getAuthSession } from "@/lib/auth"

/**
 * GET /api/territorios (público) → territorios visibles en el sitio, en el
 * orden fijo (Kwẽe Zi'j, Toribío, Tierradentro…). Con ?todos=1, quien puede
 * editar recibe también los ocultos (para el panel).
 */
export async function GET(req: Request) {
  try {
    const quiereTodos = new URL(req.url).searchParams.get("todos") === "1"
    const s = quiereTodos ? await getAuthSession().catch(() => null) : null
    const todos = ["admin", "editor"].includes(String((s?.user as { role?: string } | undefined)?.role))
    return NextResponse.json({ territorios: await listarTerritorios(db, { todos }) })
  } catch (e) {
    console.error("[territorios]", e)
    return NextResponse.json({ territorios: [] }, { status: 500 })
  }
}
