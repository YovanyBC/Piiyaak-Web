import { NextResponse } from "next/server";
import { aplicarTerritorio, territorioDeLaUrl } from "@/lib/fichas/territorio-formas"
import { db } from "@/lib/db";
import { projectDateKey, rankWords } from "@/lib/word-ranking";

const FEATURED_LIMIT = 12;

/**
 * GET /api/dictionary/featured
 *
 * "Palabras Destacadas": las palabras que más personas guardaron en
 * favoritos. Manda la cantidad de favoritos; a igualdad, primero las que
 * tienen ilustración y audio. Si hay pocos favoritos, se completa con
 * palabras con ilustración y/o audio (rotación diaria estable) y después
 * con el resto, para que la sección nunca quede vacía.
 *
 * Respuesta: { words, totalWords }. Cada palabra incluye `favoriteCount`
 * e `illustrationUrl` para mostrarla en la tarjeta.
 */
export async function GET(request?: Request) {
  try {
    const [candidates, favorites, totalWords] = await Promise.all([
      db.dictionaryWord.findMany({
        where: { status: "PUBLISHED" },
        select: {
          id: true,
          spanish: true,
          nasaYuwe: true,
          pronunciation: true,
          category: true,
          culturalContext: true,
          audioUrl: true,
          illustrationUrl: true,
        },
        orderBy: { id: "asc" },
      }),
      db.favorite.groupBy({
        by: ["wordId"],
        _count: { wordId: true },
      }),
      db.dictionaryWord.count({ where: { status: "PUBLISHED" } }),
    ]);

    const scores = new Map<string, number>(
      favorites.map((f) => [f.wordId, f._count.wordId])
    );

    const words = rankWords(candidates, {
      scores,
      dateKey: projectDateKey(),
      limit: FEATURED_LIMIT,
      mediaFirst: false,
    }).map((w) => ({ ...w, favoriteCount: scores.get(w.id) ?? 0 }));

    return NextResponse.json({
      words: await aplicarTerritorio(db, words, request ? territorioDeLaUrl(request.url) : null),
      totalWords,
    });
  } catch (error) {
    console.error("Featured words error:", error);
    return NextResponse.json(
      { words: [], message: "Internal server error" },
      { status: 500 }
    );
  }
}
