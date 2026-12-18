import { NextResponse } from "next/server"
import { aplicarTerritorio, territorioDeLaUrl } from "@/lib/fichas/territorio-formas"
import { db } from "@/lib/db"
import { safeParseExamples } from "@/lib/utils"
import {
  addSearchScores,
  isValidDateKey,
  projectDateKey,
  rankWords,
} from "@/lib/word-ranking"

/** Cuántas palabras muestra el carrusel. */
const SUGGESTED_LIMIT = 8
/** Ventana de popularidad: búsquedas y vistas de los últimos N días. */
const POPULARITY_WINDOW_DAYS = 30

/**
 * GET /api/dictionary/suggested-words
 *
 * Carrusel "Palabras sugeridas" del diccionario: las palabras MÁS BUSCADAS,
 * priorizando SIEMPRE las que tienen ilustración y/o audio.
 *
 * Popularidad (últimos 30 días):
 *   - vistas de ficha (ViewHistory, una por persona y palabra), y
 *   - búsquedas (SearchHistory) cuyo término coincide exactamente con el
 *     español o el Nasa Yuwe de la palabra (sin tildes ni mayúsculas).
 *
 * Orden: con medios primero → más popular → imagen y audio juntos →
 * rotación diaria estable. Si nadie ha buscado nada, el carrusel muestra
 * igual palabras con imagen/audio, rotando cada día.
 *
 * Query params:
 *   date — opcional (YYYY-MM-DD), para pruebas. Por defecto, hoy en Colombia.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const dateParam = searchParams.get("date")
    if (dateParam && !isValidDateKey(dateParam)) {
      return NextResponse.json({ message: "Fecha inválida" }, { status: 400 })
    }
    const dateKey = dateParam ?? projectDateKey()
    const since = new Date(Date.now() - POPULARITY_WINDOW_DAYS * 24 * 60 * 60 * 1000)

    const [candidates, views, searches] = await Promise.all([
      db.dictionaryWord.findMany({
        where: { status: "PUBLISHED" },
        select: {
          id: true,
          spanish: true,
          nasaYuwe: true,
          illustrationUrl: true,
          audioUrl: true,
        },
        orderBy: { id: "asc" },
      }),
      db.viewHistory.groupBy({
        by: ["wordId"],
        where: { createdAt: { gte: since } },
        _count: { wordId: true },
      }),
      db.searchHistory.groupBy({
        by: ["query"],
        where: { createdAt: { gte: since } },
        _count: { query: true },
        orderBy: { _count: { query: "desc" } },
        take: 500,
      }),
    ])

    if (candidates.length === 0) {
      return NextResponse.json({ words: [], date: dateKey })
    }

    const viewScores = new Map<string, number>(
      views.map((v) => [v.wordId, v._count.wordId])
    )
    const scores = addSearchScores(
      viewScores,
      candidates,
      searches.map((s) => ({ query: s.query, count: s._count.query }))
    )

    const chosen = rankWords(candidates, {
      scores,
      dateKey,
      limit: SUGGESTED_LIMIT,
      mediaFirst: true,
    })
    const chosenIds = chosen.map((c) => c.id)

    const rows = await db.dictionaryWord.findMany({
      where: { id: { in: chosenIds } },
      select: {
        id: true,
        spanish: true,
        nasaYuwe: true,
        pronunciation: true,
        audioUrl: true,
        illustrationUrl: true,
        culturalContext: true,
        category: true,
        examples: true,
      },
    })

    const byId = new Map(rows.map((r) => [r.id, r]))
    const words = chosenIds
      .map((id) => byId.get(id))
      .filter((r): r is NonNullable<typeof r> => Boolean(r))
      .map((word) => ({
        ...word,
        examples: safeParseExamples(word.examples),
      }))

    return NextResponse.json({ words: await aplicarTerritorio(db, words, territorioDeLaUrl(request.url)), date: dateKey })
  } catch (error) {
    console.error("Suggested words error:", error)
    return NextResponse.json(
      { message: "Error interno del servidor" },
      { status: 500 }
    )
  }
}
