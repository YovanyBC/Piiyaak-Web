/**
 * Matching de archivos para subida masiva de ilustraciones (Fase 3).
 *
 * Regla: el nombre del archivo (sin extensión) debe coincidir con el español
 * o el nasa yuwe de EXACTAMENTE una palabra, tras normalizar (minúsculas +
 * sin diacríticos, igual que el buscador). 0 ó 2+ coincidencias → sin match,
 * nunca se adivina.
 */

export type WordRef = { id: string; spanish: string; nasaYuwe: string }
export type FileRef = { name: string }

export type BulkMatch = { file: FileRef; wordId: string; wordLabel: string }
export type BulkUnmatched = { file: FileRef; reason: "sin coincidencia" | "ambiguo" }

/**
 * Normaliza un nombre de archivo/etiqueta para comparar: quita extensión,
 * convierte -/_ en espacios, saca diacríticos y baja a minúsculas. La usa el
 * matching del lote y el buscador de asignación manual (misma regla en ambos).
 */
export function normalizeStem(name: string): string {
  const dot = name.lastIndexOf(".")
  const stem = (dot === -1 ? name : name.slice(0, dot)).trim()
  return (
    stem
      // Los archivos suelen usar -/_ donde la palabra lleva espacios
      .replace(/[-_]+/g, " ")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
  )
}

export function matchIllustrationFiles(
  files: FileRef[],
  words: WordRef[]
): { matched: BulkMatch[]; unmatched: BulkUnmatched[] } {
  const index = new Map<string, WordRef[]>()
  for (const w of words) {
    for (const label of [w.spanish, w.nasaYuwe]) {
      const key = normalizeStem(label)
      if (!key) continue
      const list = index.get(key) ?? []
      if (!list.some((x) => x.id === w.id)) list.push(w)
      index.set(key, list)
    }
  }

  const matched: BulkMatch[] = []
  const unmatched: BulkUnmatched[] = []
  for (const file of files) {
    const key = normalizeStem(file.name)
    const candidates = key ? (index.get(key) ?? []) : []
    if (candidates.length === 1) {
      const word = candidates[0]!
      matched.push({ file, wordId: word.id, wordLabel: `${word.spanish} / ${word.nasaYuwe}` })
    } else {
      unmatched.push({
        file,
        reason: candidates.length === 0 ? "sin coincidencia" : "ambiguo",
      })
    }
  }
  return { matched, unmatched }
}

/**
 * Clave EXACTA para audios: respeta tildes, diéresis, nasales y saltillo
 * (A'te ≠ Ate, Ũ' ≠ U), pero no distingue mayúsculas (E'Ç = e'ç = E'ç) y
 * unifica las variantes del apóstrofo (’ ʼ ´ `) en '.
 */
export function claveExacta(name: string): string {
  return name
    .normalize("NFC")
    .replace(/[’ʼ´`‘]/g, "'")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("es")
}

/** Separa "Uh (águila).mp3" en forma "Uh" y pista "águila" (sin extensión). */
export function separarPista(fileName: string): { forma: string; pista: string | null } {
  const dot = fileName.lastIndexOf(".")
  const stem = (dot === -1 ? fileName : fileName.slice(0, dot)).trim()
  const m = stem.match(/^(.*?)\s*\(([^)]+)\)\s*$/)
  return m ? { forma: m[1]!.trim(), pista: m[2]!.trim() } : { forma: stem, pista: null }
}

export type AudioMatch = {
  file: FileRef
  wordIds: string[]
  labels: string[]
  reason: "sin coincidencia" | "ambiguo" | null
}

/**
 * Matching de audios: el nombre del archivo es la forma escrita exacta.
 * - Una sola ficha con esa forma → esa ficha.
 * - Varias fichas con la misma forma (homónimos: Ah = humo / cocinar) → el
 *   mismo audio va a TODAS, salvo que el nombre traiga la pista en español
 *   entre paréntesis ("Uh (águila).mp3"), que elige solo esa.
 * - Sin forma exacta → se prueba la regla flexible de siempre (una sola
 *   coincidencia sin tildes); si no, queda para asignar a mano.
 */
export function matchAudioFiles(files: FileRef[], words: WordRef[]): AudioMatch[] {
  const exacto = new Map<string, WordRef[]>()
  for (const w of words) {
    const k = claveExacta(w.nasaYuwe ?? "")
    if (!k) continue
    const list = exacto.get(k) ?? []
    if (!list.some((x) => x.id === w.id)) list.push(w)
    exacto.set(k, list)
  }
  const etiqueta = (w: WordRef) => `${w.spanish} / ${w.nasaYuwe}`
  return files.map((file) => {
    const { forma, pista } = separarPista(file.name)
    let candidatos = exacto.get(claveExacta(forma)) ?? []
    if (pista) {
      const p = normalizeStem(pista)
      const conPista = candidatos.filter((w) => {
        const sp = normalizeStem(w.spanish)
        return sp === p || sp.split(/\s*[,/;]\s*|\s*\(\s*|\s*\)\s*/).includes(p) || sp.startsWith(p + " ")
      })
      if (conPista.length > 0) candidatos = conPista
      else if (candidatos.length > 1) return { file, wordIds: [], labels: [], reason: "ambiguo" as const }
    }
    if (candidatos.length > 0) {
      return { file, wordIds: candidatos.map((w) => w.id), labels: candidatos.map(etiqueta), reason: null }
    }
    const flexible = matchIllustrationFiles([{ name: forma + ".x" }], words)
    if (flexible.matched.length === 1) {
      const m = flexible.matched[0]!
      return { file, wordIds: [m.wordId], labels: [m.wordLabel], reason: null }
    }
    return {
      file,
      wordIds: [],
      labels: [],
      reason: flexible.unmatched[0]?.reason ?? ("sin coincidencia" as const),
    }
  })
}
