/**
 * Utilidades puras para ordenar palabras en las vistas previas
 * (Palabra del Día, carrusel de sugeridas y Destacadas).
 *
 * Sin dependencias de BD: las rutas leen los datos y estas funciones
 * deciden el orden, así se prueban sin mocks.
 */

/** Zona horaria del proyecto: la "fecha de hoy" es la de Colombia. */
export const PROJECT_TIME_ZONE = "America/Bogota"

/**
 * Fecha YYYY-MM-DD en la zona horaria del proyecto. Evita que la
 * Palabra del Día cambie a las 7 p. m. (medianoche UTC).
 */
export function projectDateKey(date: Date = new Date()): string {
  // en-CA formatea como YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: PROJECT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
}

/** Acepta solo fechas YYYY-MM-DD válidas (parámetro `date` de pruebas). */
export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(value + "T00:00:00.000Z")
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

/**
 * Hash FNV-1a (32 bits) de un string. Determinista entre ejecuciones
 * (a diferencia de `dayOfYear`, no repite la misma secuencia cada año).
 */
export function hashDateKey(dateKey: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/** Normaliza para comparar: sin tildes, minúsculas, sin espacios extremos. */
export function normalizeTerm(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
}

export interface RankableWord {
  id: string
  illustrationUrl: string | null
  audioUrl: string | null
}

/** Tiene ilustración y/o audio. */
export function hasMedia(word: RankableWord): boolean {
  return Boolean(word.illustrationUrl) || Boolean(word.audioUrl)
}

/** Tiene ilustración y audio a la vez. */
export function hasBothMedia(word: RankableWord): boolean {
  return Boolean(word.illustrationUrl) && Boolean(word.audioUrl)
}

export interface RankOptions {
  /** Popularidad por id (búsquedas, vistas o favoritos). Ausente = 0. */
  scores: Map<string, number>
  /** Fecha del día: desempata y rota el relleno de forma estable. */
  dateKey: string
  /** Cuántas palabras devolver. */
  limit: number
  /**
   * true: las palabras con ilustración y/o audio van SIEMPRE antes que las
   * que no tienen, aunque estas sean más populares (carrusel).
   * false: manda la popularidad; los medios solo desempatan (Destacadas).
   */
  mediaFirst: boolean
}

/**
 * Ordena palabras por:
 *   1. (si mediaFirst) tiene ilustración y/o audio
 *   2. popularidad (score) descendente
 *   3. tiene ilustración Y audio
 *   4. tiene ilustración y/o audio (cuando no es el primer criterio)
 *   5. rotación diaria estable (hash de fecha + id)
 * y devuelve las primeras `limit`.
 */
export function rankWords<T extends RankableWord>(
  words: T[],
  { scores, dateKey, limit, mediaFirst }: RankOptions
): T[] {
  const rotation = new Map(
    words.map((w) => [w.id, hashDateKey(dateKey + "|" + w.id)])
  )
  const score = (w: T) => scores.get(w.id) ?? 0
  const sorted = [...words].sort((a, b) => {
    if (mediaFirst) {
      const m = Number(hasMedia(b)) - Number(hasMedia(a))
      if (m !== 0) return m
    }
    const s = score(b) - score(a)
    if (s !== 0) return s
    const both = Number(hasBothMedia(b)) - Number(hasBothMedia(a))
    if (both !== 0) return both
    const any = Number(hasMedia(b)) - Number(hasMedia(a))
    if (any !== 0) return any
    return (rotation.get(a.id) ?? 0) - (rotation.get(b.id) ?? 0)
  })
  return sorted.slice(0, Math.max(0, limit))
}

/**
 * Suma búsquedas a las palabras cuyo español o Nasa Yuwe coincide
 * exactamente (sin tildes ni mayúsculas) con el término buscado.
 */
export function addSearchScores(
  scores: Map<string, number>,
  words: Array<{ id: string; spanish: string; nasaYuwe: string }>,
  searches: Array<{ query: string; count: number }>
): Map<string, number> {
  const byTerm = new Map<string, number>()
  for (const s of searches) {
    const term = normalizeTerm(s.query)
    if (!term) continue
    byTerm.set(term, (byTerm.get(term) ?? 0) + s.count)
  }
  const result = new Map(scores)
  for (const w of words) {
    const es = byTerm.get(normalizeTerm(w.spanish)) ?? 0
    const nasa = normalizeTerm(w.nasaYuwe) === normalizeTerm(w.spanish)
      ? 0
      : byTerm.get(normalizeTerm(w.nasaYuwe)) ?? 0
    const add = es + nasa
    if (add > 0) result.set(w.id, (result.get(w.id) ?? 0) + add)
  }
  return result
}
