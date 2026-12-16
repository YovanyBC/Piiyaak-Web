/**
 * Reglas de escritura y búsqueda del Nasa Yuwe (ver docs/modelo-fichas.md).
 *
 * - `normalizaForma`: cómo se GUARDA una forma. Conserva tildes de nasal,
 *   cedilla y mayúsculas tal como las escribió el equipo; solo unifica lo que
 *   es la misma cosa escrita distinto (Unicode NFC, signo de glotal, espacios).
 * - `claveBusqueda`: cómo se BUSCA. Minúsculas, sin tildes, diéresis ni
 *   cedillas, sin apóstrofos: «Yũ'», «yu’» y «YU» dan «yu».
 *
 * Una sola implementación para la web, el panel, la importación y la app.
 */

/** Signo de glotal canónico (pendiente de confirmar por la comunidad). */
export const GLOTAL = "'"

/** Variantes del apóstrofo que aparecen en los datos o en los teclados. */
const VARIANTES_GLOTAL = /[’‘´`ʼʹ′＇]/g

/**
 * Marcas combinantes que aparecen en el Nasa Yuwe escrito del proyecto:
 * tilde y diéresis (las dos se usan para vocal nasal: la ficha «Vocales
 * nasales» enseña «ä ë ï ü», y otras fichas usan «ã ũ») y cedilla. Cuál de
 * las dos marcas de nasal se adopta es una decisión de la comunidad.
 */
const MARCAS_PROPIAS = new Set(["\u0303", "\u0308", "\u0327"])

export function normalizaForma(texto: string): string {
  return texto
    .normalize("NFC")
    .replace(VARIANTES_GLOTAL, GLOTAL)
    .replace(/\s+/g, " ")
    .trim()
}

export function claveBusqueda(texto: string): string {
  return normalizaForma(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/'/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * Marcas de diacríticos que no usa el Nasa Yuwe del proyecto (acentos agudos,
 * restos de texto dañado…). Sirve para señalar formas que pueden venir de otro alfabeto o
 * tener un error; no corrige nada.
 */
export function marcasAjenas(texto: string): string[] {
  const out = new Set<string>()
  for (const ch of texto.normalize("NFD")) {
    if (/\p{M}/u.test(ch) && !MARCAS_PROPIAS.has(ch)) out.add(ch)
  }
  return [...out]
}

export type Marca =
  | { tipo: "prestamo"; lengua: string }
  | { tipo: "genero"; valor: "masculino" | "femenino" }
  | { tipo: "otra"; texto: string }

const LENGUAS: Record<string, string> = { esp: "español", espanol: "español", "español": "español" }

/**
 * Separa las marcas entre paréntesis que hoy están dentro del texto
 * («Namiku (Esp)», «Yo (Masculino)») para guardarlas como datos.
 */
export function separaMarcas(texto: string): { texto: string; marcas: Marca[] } {
  const marcas: Marca[] = []
  const limpio = texto.replace(/\(([^()]*)\)/g, (_m, dentro: string) => {
    const v = dentro.trim()
    const k = v.toLowerCase()
    if (LENGUAS[k]) marcas.push({ tipo: "prestamo", lengua: LENGUAS[k] })
    else if (k === "masculino" || k === "femenino") marcas.push({ tipo: "genero", valor: k })
    else if (v) marcas.push({ tipo: "otra", texto: v })
    return " "
  })
  return { texto: limpio.replace(/\s+/g, " ").trim(), marcas }
}

/** Slug ASCII para URLs (`yu-c00345`). */
export function slugify(texto: string): string {
  return claveBusqueda(texto)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}
