import { CARTILLAS, type Cartilla, type UnidadCartilla } from "./datos"

export type Destino =
  | { tipo: "cartilla"; cartilla: Cartilla }
  | { tipo: "unidad"; cartilla: Cartilla; unidad: UnidadCartilla; pagina: string | null; codigos: string[] }

/** «C1», «C1-U01», «C1-U01-P10» o «C0-P12» (también en minúscula). */
export function buscarCartilla(texto: string): Destino | null {
  const m = /^C(\d)(?:-U(\d{1,2}))?(?:-P(\d{1,2}))?$/i.exec(decodeURIComponent(texto).trim())
  if (!m) return null
  const cartilla = CARTILLAS.find((c) => c.codigo === `C${m[1]}`)
  if (!cartilla) return null
  const pagina = m[3] ? String(Number(m[3])) : null
  if (!m[2] && !pagina) return { tipo: "cartilla", cartilla }
  const unidad = m[2]
    ? cartilla.unidades.find((u) => u.codigo === `${cartilla.codigo}-U${m[2].padStart(2, "0")}`)
    : cartilla.unidades.find((u) => pagina && u.paginas[pagina])
  if (!unidad) return null
  // Página sin palabras propias (un juego, un texto): se muestra toda la unidad.
  const propias = pagina ? unidad.paginas[pagina] : undefined
  const codigos = propias ?? [...new Set(Object.values(unidad.paginas).flat())]
  return { tipo: "unidad", cartilla, unidad, pagina: propias ? pagina : null, codigos }
}
