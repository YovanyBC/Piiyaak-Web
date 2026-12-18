import { NextResponse } from "next/server"
import { aplicarTerritorio, territorioDeLaUrl } from "@/lib/fichas/territorio-formas"
import { db } from "@/lib/db"
import { safeParseExamples } from "@/lib/utils"
import { hashDateKey, isValidDateKey, projectDateKey } from "@/lib/word-ranking"

const WORD_SELECT = {
  id: true,
  spanish: true,
  nasaYuwe: true,
  pronunciation: true,
  audioUrl: true,
  illustrationUrl: true,
  culturalContext: true,
  category: true,
  examples: true,
} as const

/**
 * GET /api/dictionary/word-of-day
 *
 * "Palabra del Día" de la portada. Determinista por fecha:
 *   - La fecha es la de Colombia (America/Bogota): no cambia a las 7 p. m.
 *   - Se elige entre las palabras PUBLICADAS con ilustración y/o audio,
 *     para que la vista previa se pueda ver y escuchar sin abrir la ficha.
 *     Si no hay ninguna con medios, se elige entre todas las publicadas.
 *   - Índice = hash FNV-1a(fecha) % total, sobre orden estable `id asc`
 *     (insertar palabras nuevas no reordena las existentes).
 *
 * Query params:
 *   date — opcional (YYYY-MM-DD), para pruebas.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const dateParam = searchParams.get("date")
    if (dateParam && !isValidDateKey(dateParam)) {
      return NextResponse.json({ message: "Fecha inválida" }, { status: 400 })
    }
    const dateKey = dateParam ?? projectDateKey()

    // Grupos por prioridad: con ilustración → con audio → cualquiera publicada.
    const tiers: Record<string, unknown>[] = [
      { status: "PUBLISHED", illustrationUrl: { not: null } },
      {
        status: "PUBLISHED",
        OR: [{ illustrationUrl: { not: null } }, { audioUrl: { not: null } }],
      },
      { status: "PUBLISHED" },
    ]
    let where: Record<string, unknown> = tiers[0]
    let total = 0
    for (const tier of tiers) {
      where = tier
      total = await db.dictionaryWord.count({ where })
      if (total > 0) break
    }

    if (total === 0) {
      return NextResponse.json({ word: null, date: dateKey })
    }

    const words = await db.dictionaryWord.findMany({
      where,
      select: WORD_SELECT,
      orderBy: { id: "asc" },
      skip: hashDateKey(dateKey) % total,
      take: 1,
    })

    if (words.length === 0) {
      return NextResponse.json({ word: null, date: dateKey })
    }

    const [word] = await aplicarTerritorio(db, [words[0]!], territorioDeLaUrl(request.url))
    return NextResponse.json({
      word: { ...word, examples: safeParseExamples(word.examples) },
      date: dateKey,
    })
  } catch (error) {
    console.error("Word of the day error:", error)
    return NextResponse.json(
      { message: "Error interno del servidor" },
      { status: 500 }
    )
  }
}
