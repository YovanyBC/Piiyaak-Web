/**
 * Mayúsculas y minúsculas del Nasa Yuwe: E'Ç, e'ç y E'ç son la misma forma.
 * Respeta letras con tilde, diéresis, cedilla y saltillo (NFC).
 */
export type Caja = "minusculas" | "mayusculas" | "primera"

export function cambiarCaja(texto: string, caja: Caja): string {
  const t = texto.normalize("NFC")
  if (caja === "minusculas") return t.toLocaleLowerCase("es")
  if (caja === "mayusculas") return t.toLocaleUpperCase("es")
  const min = t.toLocaleLowerCase("es")
  const i = min.search(/\p{L}/u)
  if (i === -1) return min
  const letra = Array.from(min.slice(i))[0]!
  return min.slice(0, i) + letra.toLocaleUpperCase("es") + min.slice(i + letra.length)
}
