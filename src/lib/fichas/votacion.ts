/**
 * Reglas de votación de PIIYAAK (decididas con el equipo, dic-2026):
 * - Nadie publica solo. Una sugerencia se aprueba cuando al menos el
 *   `porcentaje` (75 %) de los votos emitidos son a favor y hay al menos
 *   `minimo` votos (para que dos personas no decidan solas).
 * - Solo votan representantes del territorio con mandato vigente.
 * - El autor no vota sobre lo suyo.
 * - Cada persona tiene un voto por versión de la sugerencia (puede cambiarlo);
 *   si el autor edita la sugerencia, los votos anteriores dejan de contar.
 * - «Pedir cambios» cuenta como voto no favorable (decisión provisional,
 *   configurable aquí si la comunidad decide otra cosa).
 */

export type DecisionVoto = "APROBAR" | "PEDIR_CAMBIOS" | "RECHAZAR"

export type Voto = {
  userId: string
  decision: DecisionVoto
  versionSugerencia: number
  creadoEn: Date | string
}

export type ReglaVotacion = { porcentaje: number; minimo: number }

export const REGLA_POR_DEFECTO: ReglaVotacion = { porcentaje: 75, minimo: 3 }

export type Resultado = {
  aFavor: number
  noFavorables: number
  emitidos: number
  porcentajeAFavor: number
  faltanVotos: number
  aprobada: boolean
}

/** Último voto de cada persona para la versión vigente (sin el autor). */
export function votosVigentes(votos: Voto[], version: number, autorId: string): Voto[] {
  const porUsuario = new Map<string, Voto>()
  for (const v of votos) {
    if (v.versionSugerencia !== version || v.userId === autorId) continue
    const prev = porUsuario.get(v.userId)
    if (!prev || new Date(v.creadoEn).getTime() >= new Date(prev.creadoEn).getTime()) porUsuario.set(v.userId, v)
  }
  return [...porUsuario.values()]
}

export function resultadoVotacion(votos: Voto[], regla: ReglaVotacion = REGLA_POR_DEFECTO): Resultado {
  const aFavor = votos.filter((v) => v.decision === "APROBAR").length
  const emitidos = votos.length
  const noFavorables = emitidos - aFavor
  const porcentajeAFavor = emitidos ? Math.round((aFavor / emitidos) * 1000) / 10 : 0
  const aprobada = emitidos >= regla.minimo && aFavor * 100 >= regla.porcentaje * emitidos
  return {
    aFavor,
    noFavorables,
    emitidos,
    porcentajeAFavor,
    faltanVotos: Math.max(0, regla.minimo - emitidos),
    aprobada,
  }
}
