/**
 * Categorías gramaticales: siempre se guardan con el mismo identificador
 * (minúscula y sin tilde: «sustantivo», «preposicion»), venga como venga
 * escrito en un archivo o un formulario. El nombre visible lo pone la página.
 */
export const CATEGORIAS_CONOCIDAS = [
  "sustantivo",
  "verbo",
  "adjetivo",
  "adverbio",
  "pronombre",
  "interrogativo",
  "numeral",
  "preposicion",
  "conjuncion",
  "conector",
  "interjeccion",
  "expresion",
  "frase",
  "onomatopeya",
  "particula",
  "sufijo",
] as const

const CONOCIDAS = new Set<string>(CATEGORIAS_CONOCIDAS)
const CORRECCIONES: Record<string, string> = { onamatopeya: "onomatopeya" }

const sinTildes = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "")

/** «Sustantivo, VERBO» → «sustantivo, verbo»; «Preposición» → «preposicion»; vacío → null. */
export function normalizarCategoria(valor: unknown): string | null {
  if (typeof valor !== "string") return null
  const partes = valor
    .split(",")
    .map((p) => p.trim().replace(/\s+/g, " ").toLocaleLowerCase("es"))
    .filter(Boolean)
    .map((p) => {
      const id = CORRECCIONES[sinTildes(p)] ?? sinTildes(p)
      // Una categoría que no está en la lista se conserva como la escribieron, en minúscula.
      return CONOCIDAS.has(id) ? id : p
    })
  return partes.length ? [...new Set(partes)].join(", ") : null
}
