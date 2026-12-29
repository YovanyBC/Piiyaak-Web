/**
 * Validación directa de una forma que ya está publicada: un representante
 * del territorio ve, por ejemplo, «Yat» y vota «Está correcta». No hace falta
 * que alguien la proponga primero: la primera votación abre una sugerencia
 * «validar tal como está» (autor: la comunidad), y se aprueba con la regla de
 * siempre (75 % a favor y al menos 3 votos). Al aprobarse, la forma queda
 * VALIDADA. Si alguien pide cambios, su comentario queda para el equipo.
 */
import type { PrismaClient } from "@prisma/client"
import { crearSugerencia, esRepresentante, estadoVotacion, ErrorSugerencia, votar } from "./sugerencias"
import type { DecisionVoto } from "./votacion"

type Db = PrismaClient

/** Autor de las sugerencias de validación: nadie en particular, así todos los representantes pueden votar. */
export const AUTOR_COMUNIDAD = "validacion-comunitaria"

async function abierta(db: Db, escrituraId: string) {
  return db.sugerencia.findFirst({
    where: { elemento: "ESCRITURA", elementoId: escrituraId, tipo: "CAMBIAR", estado: "ABIERTA", autorId: AUTOR_COMUNIDAD },
    orderBy: { creadoEn: "desc" },
  })
}

export type EstadoValidacion = {
  escrituraId: string
  forma: string
  territorioId: string | null
  validada: boolean
  puedeVotar: boolean
  miVoto: DecisionVoto | null
  aFavor: number
  emitidos: number
  faltanVotos: number
  porcentaje: number
  minimo: number
}

export async function estadoValidacion(db: Db, escrituraId: string, userId: string | null): Promise<EstadoValidacion> {
  const e = await db.escritura.findFirst({ where: { id: escrituraId, eliminadoEn: null }, select: { id: true, forma: true, territorioId: true, estado: true } })
  if (!e) throw new ErrorSugerencia("La escritura no existe", 404)
  const s = await abierta(db, e.id)
  const r = s ? await estadoVotacion(db, s.id) : null
  const puedeVotar = !!userId && !!e.territorioId && e.estado !== "VALIDADO" && (await esRepresentante(db, userId, e.territorioId))
  const mio =
    s && userId
      ? await db.revision.findFirst({ where: { sugerenciaId: s.id, userId, versionSugerencia: s.version }, select: { decision: true } })
      : null
  return {
    escrituraId: e.id,
    forma: e.forma,
    territorioId: e.territorioId,
    validada: e.estado === "VALIDADO",
    puedeVotar,
    miVoto: (mio?.decision as DecisionVoto | undefined) ?? null,
    aFavor: r?.aFavor ?? 0,
    emitidos: r?.emitidos ?? 0,
    faltanVotos: r ? r.faltanVotos : 3,
    porcentaje: r?.regla.porcentaje ?? 75,
    minimo: r?.regla.minimo ?? 3,
  }
}

/** Un representante vota que la forma está (o no) correcta. */
export async function votarValidacion(
  db: Db,
  p: { escrituraId: string; userId: string; responsable: string; decision: DecisionVoto; comentario?: string }
) {
  const e = await db.escritura.findFirst({ where: { id: p.escrituraId, eliminadoEn: null }, select: { id: true, forma: true, territorioId: true, estado: true } })
  if (!e) throw new ErrorSugerencia("La escritura no existe", 404)
  if (e.estado === "VALIDADO") throw new ErrorSugerencia("Esta forma ya está validada", 409)
  if (!e.territorioId || !(await esRepresentante(db, p.userId, e.territorioId)))
    throw new ErrorSugerencia("Solo votan los representantes con mandato vigente en este territorio", 403)
  let s = await abierta(db, e.id)
  if (!s) {
    s = await crearSugerencia(
      db,
      { tipo: "CAMBIAR", elemento: "ESCRITURA", elementoId: e.id, campo: "forma", valor: e.forma, comentario: "Validación de la forma tal como está publicada." },
      AUTOR_COMUNIDAD
    )
  }
  return votar(db, { sugerenciaId: s.id, userId: p.userId, responsable: p.responsable, decision: p.decision, comentario: p.comentario })
}
