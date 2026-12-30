/**
 * Revisión comunitaria de ejemplos, con la misma regla que las fichas
 * (75 % a favor y al menos 3 votos de representantes del territorio):
 *
 * - «Está bien»: la primera votación abre una sugerencia «validar tal como
 *   está» (autor: la comunidad). Al aprobarse, el ejemplo queda VALIDADO.
 * - «Sugerir un cambio»: un colaborador propone otra frase, otra forma
 *   hablada u otra traducción. Al aprobarse se aplica, se vuelven a partir
 *   las piezas y el ejemplo queda VALIDADO.
 *
 * Nada se borra: las sugerencias quedan con su historial.
 */
import type { PrismaClient } from "@prisma/client"
import { esRepresentante, estadoVotacion, ErrorSugerencia, puedeSugerir, votar } from "@/lib/fichas/sugerencias"
import { AUTOR_COMUNIDAD } from "@/lib/fichas/validacion"
import type { DecisionVoto } from "@/lib/fichas/votacion"
import { normalizaForma } from "@/lib/nasa-yuwe/normaliza"
export { aplicarSugerenciaEjemplo } from "./revision-aplicar"
import { editarEjemplo } from "./ejemplos"

type Db = PrismaClient

import type { TextoEjemplo } from "./revision-aplicar"
export type { TextoEjemplo }

const limpio = (v: unknown, max = 400) => (typeof v === "string" ? v.trim().slice(0, max) : "")

async function ejemploDe(db: Db, id: string) {
  const e = await db.ejemplo.findFirst({
    where: { id, eliminadoEn: null },
    select: { id: true, lenta: true, rapida: true, es: true, estado: true, territorioId: true, piezas: { select: { fichaId: true }, orderBy: { orden: "asc" } } },
  })
  if (!e) throw new ErrorSugerencia("El ejemplo no existe", 404)
  if (e.estado === "RETIRADO") throw new ErrorSugerencia("El ejemplo está archivado", 409)
  return e
}

const abiertas = (db: Db, ejemploId: string) =>
  db.sugerencia.findMany({
    where: { elemento: "EJEMPLO", elementoId: ejemploId, estado: "ABIERTA" },
    orderBy: { creadoEn: "asc" },
    include: { revisiones: true },
  })

/** Sugerencia de validar el ejemplo tal como está (la abre el primer voto). */
async function sugerenciaValidar(db: Db, e: Awaited<ReturnType<typeof ejemploDe>>) {
  const ya = await db.sugerencia.findFirst({
    where: { elemento: "EJEMPLO", elementoId: e.id, estado: "ABIERTA", autorId: AUTOR_COMUNIDAD },
  })
  if (ya) return ya
  const antes: TextoEjemplo = { lenta: e.lenta, rapida: e.rapida, es: e.es }
  return db.sugerencia.create({
    data: {
      tipo: "CAMBIAR",
      elemento: "EJEMPLO",
      elementoId: e.id,
      fichaId: e.piezas.find((p) => p.fichaId)?.fichaId ?? null,
      territorioId: e.territorioId ?? "wila",
      contenido: { campo: "validar", valor: antes, antes, comentario: "Validación del ejemplo tal como está." },
      autorId: AUTOR_COMUNIDAD,
    },
  })
}

/** Un representante del territorio vota sobre el ejemplo («Está bien» o pide cambios). */
export async function votarEjemplo(
  db: Db,
  p: { ejemploId: string; userId: string; responsable: string; decision: DecisionVoto; comentario?: string; sugerenciaId?: string }
) {
  const e = await ejemploDe(db, p.ejemploId)
  if (e.estado === "VALIDADO" && !p.sugerenciaId) throw new ErrorSugerencia("Este ejemplo ya está validado", 409)
  const terr = e.territorioId ?? "wila"
  if (!(await esRepresentante(db, p.userId, terr))) throw new ErrorSugerencia("Solo votan los representantes con mandato vigente en este territorio", 403)
  let sugId = p.sugerenciaId
  if (sugId) {
    const s = await db.sugerencia.findFirst({ where: { id: sugId, elemento: "EJEMPLO", elementoId: e.id } })
    if (!s) throw new ErrorSugerencia("La sugerencia no es de este ejemplo", 404)
  } else sugId = (await sugerenciaValidar(db, e)).id
  const r = await votar(db, { sugerenciaId: sugId, userId: p.userId, responsable: p.responsable, decision: p.decision, comentario: p.comentario })
  // Si se aplicó un cambio de frase, se vuelven a partir las piezas.
  if (r.aplicada) await editarEjemplo(db, e.id, { reanalizar: true }).catch(() => {})
  return r
}

/** Un colaborador propone otra versión del ejemplo. */
export async function sugerirCambioEjemplo(
  db: Db,
  p: { ejemploId: string; user: { id: string; role?: string | null }; lenta?: unknown; rapida?: unknown; es?: unknown; comentario?: unknown }
) {
  if (!(await puedeSugerir(db, p.user))) throw new ErrorSugerencia("Para sugerir cambios, primero ofrécete como colaborador.", 403)
  const e = await ejemploDe(db, p.ejemploId)
  const valor: TextoEjemplo = {
    lenta: normalizaForma(limpio(p.lenta) || e.lenta),
    rapida: p.rapida === undefined ? e.rapida : limpio(p.rapida) ? normalizaForma(limpio(p.rapida)) : null,
    es: limpio(p.es) || e.es,
  }
  if (valor.lenta === e.lenta && valor.rapida === e.rapida && valor.es === e.es)
    throw new ErrorSugerencia("La sugerencia es igual al ejemplo actual. Cambia la frase, la forma hablada o la traducción.")
  return db.sugerencia.create({
    data: {
      tipo: "CAMBIAR",
      elemento: "EJEMPLO",
      elementoId: e.id,
      fichaId: e.piezas.find((x) => x.fichaId)?.fichaId ?? null,
      territorioId: e.territorioId ?? "wila",
      contenido: { campo: "ejemplo", valor, antes: { lenta: e.lenta, rapida: e.rapida, es: e.es }, comentario: limpio(p.comentario, 1000) || null },
      autorId: p.user.id,
    },
    select: { id: true },
  })
}

export type SugerenciaEjemploVista = {
  id: string
  campo: "validar" | "ejemplo"
  valor: TextoEjemplo
  comentario: string | null
  esMia: boolean
  miVoto: DecisionVoto | null
  aFavor: number
  emitidos: number
  faltanVotos: number
  comentarios: string[]
}

/** Estado de revisión de varios ejemplos para una persona. */
export async function revisionDeEjemplos(db: Db, ejemploIds: string[], userId: string | null) {
  const out = new Map<string, { puedeVotar: boolean; sugerencias: SugerenciaEjemploVista[] }>()
  if (!ejemploIds.length) return out
  const ejemplos = await db.ejemplo.findMany({ where: { id: { in: ejemploIds } }, select: { id: true, territorioId: true, estado: true } })
  const sugs = await db.sugerencia.findMany({
    where: { elemento: "EJEMPLO", elementoId: { in: ejemploIds }, estado: "ABIERTA" },
    include: { revisiones: true },
    orderBy: { creadoEn: "asc" },
  })
  const terrs = [...new Set(ejemplos.map((e) => e.territorioId ?? "wila"))]
  const repDe = new Map<string, boolean>()
  for (const t of terrs) repDe.set(t, !!userId && (await esRepresentante(db, userId, t)))
  for (const e of ejemplos) {
    const lista: SugerenciaEjemploVista[] = []
    for (const s of sugs.filter((x) => x.elementoId === e.id)) {
      const c = s.contenido as Record<string, unknown>
      const v = await estadoVotacion(db, s.id)
      const mio = s.revisiones.find((r) => r.userId === userId && r.versionSugerencia === s.version)
      lista.push({
        id: s.id,
        campo: c.campo === "ejemplo" ? "ejemplo" : "validar",
        valor: c.valor as TextoEjemplo,
        comentario: (c.comentario as string) ?? null,
        esMia: s.autorId === userId,
        miVoto: (mio?.decision as DecisionVoto | undefined) ?? null,
        aFavor: v.aFavor,
        emitidos: v.emitidos,
        faltanVotos: v.faltanVotos,
        comentarios: s.revisiones.filter((r) => r.versionSugerencia === s.version && r.comentario).map((r) => r.comentario!),
      })
    }
    out.set(e.id, { puedeVotar: (repDe.get(e.territorioId ?? "wila") ?? false) && e.estado !== "VALIDADO", sugerencias: lista })
  }
  return out
}

export { abiertas as sugerenciasAbiertasDeEjemplo }
