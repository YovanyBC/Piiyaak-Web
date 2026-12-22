import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { palabrasDeTema } from "@/lib/fichas/temas-publicos"
import { aplicarTerritorio, territorioDeLaUrl } from "@/lib/fichas/territorio-formas"

/** GET /api/dictionary/temas/[slug]?territorio=… → palabras del tema y sus subtemas. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const r = await palabrasDeTema(db, (await params).slug)
    if (!r) return NextResponse.json({ message: "Tema no encontrado" }, { status: 404 })
    return NextResponse.json({ nombre: r.nombre, palabras: await aplicarTerritorio(db, r.palabras, territorioDeLaUrl(req.url)) })
  } catch (e) {
    console.error("[temas] palabras", e)
    return NextResponse.json({ message: "No se pudieron cargar las palabras" }, { status: 500 })
  }
}
