import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { safeParseExamples } from '@/lib/utils'
import { fichaPublica, type FichaPublica } from '@/lib/fichas/ficha-publica'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const word = await db.dictionaryWord.findUnique({
      where: { id, status: 'PUBLISHED' },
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
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!word) {
      return NextResponse.json(
        { message: 'Word not found' },
        { status: 404 }
      )
    }

    // Parse examples JSON if it exists
    // Fase 5: datos de la ficha comunitaria. Si fallan, la palabra se
    // muestra igual que antes (la ficha es un complemento).
    let ficha: FichaPublica | null = null
    try {
      ficha = await fichaPublica(db, id)
    } catch (e) {
      console.error('Ficha pública:', e)
    }

    const parsedWord = {
      ...word,
      examples: safeParseExamples(word.examples),
      ficha,
    }

    return NextResponse.json(parsedWord)
  } catch (error) {
    console.error('Get word error:', error)
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    )
  }
}
