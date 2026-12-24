import { NextResponse } from "next/server"
import { GRUPOS_CONSONANTES, VARIACIONES, VOCALES_BASE } from "@/lib/alfabeto"
import { sonidosConEjemplos } from "@/lib/sonidos-db"

export const dynamic = "force-dynamic"

/**
 * GET /api/sonidos (público) → el alfabeto unificado con su audio y su
 * palabra de ejemplo. Lo usa la app móvil para la pantalla «Sonidos».
 */
export async function GET() {
  try {
    const sonidos = await sonidosConEjemplos()
    return NextResponse.json({
      vocales: VARIACIONES.map((v) => ({
        id: v.id,
        titulo: v.titulo,
        formas: VOCALES_BASE.map((b) => v.forma(b)),
      })),
      consonantes: GRUPOS_CONSONANTES,
      sonidos: sonidos.map((s) => ({
        id: s.id,
        audioUrl: s.audioUrl,
        ejemplo: s.ejemplo
          ? { id: s.ejemplo.id, nasaYuwe: s.ejemplo.nasaYuwe, spanish: s.ejemplo.spanish, audioUrl: s.ejemplo.audioUrl ?? null }
          : null,
      })),
    })
  } catch (e) {
    console.error("[api/sonidos]", e)
    return NextResponse.json({ message: "No se pudieron cargar los sonidos" }, { status: 500 })
  }
}
