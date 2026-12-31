/** Lo que la persona buscó y encontró dentro de una ficha, para mostrarlo al abrirla. */
import type { Coincidencia } from "./dentro"

let ultima: { fichaId: string; coincidencia: Coincidencia } | null = null

export const recordarCoincidencia = (fichaId: string, coincidencia: Coincidencia | null | undefined) => {
  ultima = coincidencia ? { fichaId, coincidencia } : null
}
export const coincidenciaDe = (fichaId: string): Coincidencia | null => (ultima && ultima.fichaId === fichaId ? ultima.coincidencia : null)

export const NOMBRE_COINCIDENCIA: Record<Coincidencia["tipo"], string> = {
  forma: "Forma de esta palabra",
  conjugacion: "Conjugación propuesta (sin validar)",
  ejemplo: "Ejemplo de uso",
  contexto: "Contexto cultural",
  escritura: "Otra escritura",
  traduccion: "Otro significado",
}
