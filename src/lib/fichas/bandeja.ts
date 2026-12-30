/**
 * Lecturas para el panel de revisión: bandeja por territorio y detalle de
 * una sugerencia con su ficha, los votos y el historial de versiones.
 */
import type { PrismaClient } from "@prisma/client"
import { esRepresentante, estadoVotacion, reglaDe } from "./sugerencias"
import { resultadoVotacion, votosVigentes } from "./votacion"
import { AUTOR_COMUNIDAD } from "./validacion"

type Db = PrismaClient

export type FiltroBandeja = {
  territorioId?: string | null
  estado?: string | null // ABIERTA (por defecto), APROBADA, RECHAZADA, TODAS…
  mias?: boolean
  pendientesDe?: string | null // userId: solo las que esa persona aún no ha votado
}

const nombreDe = (u: { name: string | null; email: string } | undefined, id?: string) =>
  id === AUTOR_COMUNIDAD ? "Validación comunitaria" : u?.name || u?.email?.split("@")[0] || "—"

export async function listarBandeja(db: Db, userId: string, f: FiltroBandeja = {}) {
  const estado = f.estado && f.estado !== "TODAS" ? f.estado : f.estado === "TODAS" ? undefined : "ABIERTA"
  const sugerencias = await db.sugerencia.findMany({
    where: {
      // Los ejemplos se revisan en su propia sección (/revision/ejemplos).
      elemento: { not: "EJEMPLO" },
      ...(estado ? { estado: estado as "ABIERTA" } : {}),
      ...(f.territorioId ? { territorioId: f.territorioId } : {}),
      ...(f.mias ? { autorId: userId } : {}),
    },
    include: { revisiones: true },
    orderBy: { creadoEn: "desc" },
    take: 200,
  })

  const fichaIds = [...new Set(sugerencias.map((s) => s.fichaId).filter((x): x is string => !!x))]
  const words = fichaIds.length
    ? await db.dictionaryWord.findMany({
        where: { id: { in: fichaIds } },
        select: { id: true, spanish: true, nasaYuwe: true, illustrationUrl: true },
      })
    : []
  const wordPorId = new Map(words.map((w) => [w.id, w]))
  const autores = await db.user.findMany({
    where: { id: { in: [...new Set(sugerencias.map((s) => s.autorId))] } },
    select: { id: true, name: true, email: true },
  })
  const autorPorId = new Map(autores.map((a) => [a.id, a]))
  const territorios = await db.territorio.findMany({ select: { id: true, corto: true, porcentajeAprobacion: true, minimoVotos: true } })
  const terrPorId = new Map(territorios.map((t) => [t.id, t]))
  const mandatos = await db.miembroTerritorio.findMany({
    where: { userId, rol: "REPRESENTANTE", desde: { lte: new Date() }, OR: [{ hasta: null }, { hasta: { gt: new Date() } }] },
    select: { territorioId: true },
  })
  const represento = new Set(mandatos.map((m) => m.territorioId))

  const items = sugerencias.map((s) => {
    const t = s.territorioId ? terrPorId.get(s.territorioId) : undefined
    const regla = t ? { porcentaje: t.porcentajeAprobacion, minimo: t.minimoVotos } : undefined
    const vig = votosVigentes(
      s.revisiones.map((r) => ({ userId: r.userId, decision: r.decision, versionSugerencia: r.versionSugerencia, creadoEn: r.creadoEn })),
      s.version,
      s.autorId
    )
    const miVoto = vig.find((v) => v.userId === userId)?.decision ?? null
    const w = s.fichaId ? wordPorId.get(s.fichaId) : undefined
    const c = s.contenido as Record<string, unknown>
    return {
      id: s.id,
      tipo: s.tipo,
      elemento: s.elemento,
      estado: s.estado,
      territorio: t?.corto ?? s.territorioId,
      territorioId: s.territorioId,
      creadoEn: s.creadoEn,
      autor: nombreDe(autorPorId.get(s.autorId), s.autorId),
      esMia: s.autorId === userId,
      ficha: w
        ? { id: w.id, spanish: w.spanish, nasaYuwe: w.nasaYuwe, illustrationUrl: w.illustrationUrl }
        : s.tipo === "CREAR"
          ? { id: null, spanish: String(c.spanish ?? ""), nasaYuwe: String(c.nasaYuwe ?? ""), illustrationUrl: null }
          : null,
      contenido: c,
      votos: resultadoVotacion(vig, regla),
      miVoto,
      puedoVotar: s.estado === "ABIERTA" && s.autorId !== userId && !!s.territorioId && represento.has(s.territorioId),
    }
  })
  return f.pendientesDe ? items.filter((i) => i.puedoVotar && !i.miVoto) : items
}

export async function detalleSugerencia(db: Db, id: string, userId: string) {
  const s = await db.sugerencia.findUnique({ where: { id }, include: { revisiones: { orderBy: { creadoEn: "asc" } } } })
  if (!s) return null
  const usuarios = await db.user.findMany({
    where: { id: { in: [s.autorId, ...s.revisiones.map((r) => r.userId)] } },
    select: { id: true, name: true, email: true },
  })
  const uPorId = new Map(usuarios.map((u) => [u.id, u]))
  const ficha = s.fichaId
    ? await db.ficha.findUnique({
        where: { id: s.fichaId },
        include: {
          categoria: true,
          glosas: { where: { eliminadoEn: null }, orderBy: { principal: "desc" } },
          escrituras: { where: { eliminadoEn: null }, orderBy: { principal: "desc" }, include: { territorio: { select: { corto: true } } } },
        },
      })
    : null
  const word = s.fichaId
    ? await db.dictionaryWord.findUnique({ where: { id: s.fichaId }, select: { illustrationUrl: true, audioUrl: true, status: true } })
    : null
  const versiones = s.fichaId
    ? await db.version.findMany({ where: { elemento: "FICHA", elementoId: s.fichaId }, orderBy: { numero: "desc" }, take: 50 })
    : []
  const otras = s.fichaId
    ? await db.sugerencia.findMany({
        where: { fichaId: s.fichaId, id: { not: s.id } },
        orderBy: { creadoEn: "desc" },
        take: 20,
        select: { id: true, tipo: true, estado: true, contenido: true, creadoEn: true },
      })
    : []
  const votacion = await estadoVotacion(db, s.id)
  const puedoVotar =
    s.estado === "ABIERTA" && s.autorId !== userId && !!s.territorioId && (await esRepresentante(db, userId, s.territorioId))
  const terr = s.territorioId ? await db.territorio.findUnique({ where: { id: s.territorioId }, select: { corto: true, nombre: true } }) : null
  return {
    sugerencia: {
      id: s.id,
      tipo: s.tipo,
      elemento: s.elemento,
      elementoId: s.elementoId,
      estado: s.estado,
      version: s.version,
      contenido: s.contenido,
      creadoEn: s.creadoEn,
      autor: nombreDe(uPorId.get(s.autorId), s.autorId),
      esMia: s.autorId === userId,
      territorio: terr,
    },
    votacion,
    regla: await reglaDe(db, s.territorioId),
    puedoVotar,
    votos: s.revisiones.map((r) => ({
      quien: nombreDe(uPorId.get(r.userId)),
      esMio: r.userId === userId,
      decision: r.decision,
      comentario: r.comentario,
      vigente: r.versionSugerencia === s.version,
      creadoEn: r.creadoEn,
    })),
    ficha: ficha && {
      id: ficha.id,
      codigo: ficha.codigo,
      estado: ficha.estado,
      categoria: ficha.categoria?.nombre ?? null,
      categoriaId: ficha.categoriaId,
      notaCultural: ficha.notaCultural,
      glosas: ficha.glosas.map((g) => ({ id: g.id, texto: g.texto, principal: g.principal, estado: g.estado })),
      escrituras: ficha.escrituras.map((e) => ({
        id: e.id,
        forma: e.forma,
        territorio: e.territorio?.corto ?? null,
        alfabeto: e.alfabeto,
        principal: e.principal,
        estado: e.estado,
      })),
      illustrationUrl: word?.illustrationUrl ?? null,
      audioUrl: word?.audioUrl ?? null,
    },
    versiones: versiones.map((v) => ({ numero: v.numero, creadoEn: v.creadoEn, datos: v.datos, sugerenciaId: v.sugerenciaId })),
    otras,
  }
}
