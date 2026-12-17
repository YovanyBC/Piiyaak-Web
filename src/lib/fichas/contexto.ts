/**
 * El «contexto cultural» del diccionario anterior traía casi siempre una
 * etiqueta de categoría («Anatomía», «Animal - Ave salvaje», «Palabra de la
 * lengua Nasa Yuwe, dialecto Wila»…) en lugar de un texto. Eso ya lo dicen
 * la categoría y los temas, así que esas etiquetas se quitan. Se conserva
 * todo texto que parezca escrito de verdad (una oración larga).
 */
export const CONTEXTO_GENERICO = "Palabra de la lengua Nasa Yuwe, dialecto Wila"

export function esContextoPorDefecto(texto: string | null | undefined): boolean {
  if (!texto) return false
  const t = texto.trim()
  if (!t) return true
  if (t === CONTEXTO_GENERICO) return true
  const palabras = t.split(/\s+/).length
  // Etiquetas: pocas palabras y sin forma de oración.
  return palabras <= 4 && !/[.!?]/.test(t)
}
