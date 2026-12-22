/**
 * Textos del inicio en Nasa Yuwe según el territorio elegido. Solo se
 * muestran cuando el visitante eligió ese territorio; si no, va el español.
 * Las formas las da el equipo (fuente: conocimiento propio PIIYAAK).
 */
export type TextosInicio = { saludo: string; titulo: string }

export const INICIO_POR_TERRITORIO: Record<string, TextosInicio> = {
  wila: { saludo: "Weçx yuwe'kwe", titulo: "Nasa Yuwe piiyaak" },
}

export const INICIO_ESPANOL: TextosInicio = {
  saludo: "Bienvenidos a PIIYAAK",
  titulo: "¡Aprendamos Nasa Yuwe!",
}
