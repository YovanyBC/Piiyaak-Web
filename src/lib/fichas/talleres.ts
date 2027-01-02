/**
 * Talleres comunitarios (informe: «Talleres»). Un taller tiene territorio,
 * fecha, asistentes y una agenda de fichas. Por cada ficha se anota la
 * historia/origen, la pronunciación y la escritura acordada, y el resultado:
 * CONSENSO, SIN_CONSENSO o APLAZADA (a veces «se resuelve discutiendo otra
 * palabra»). Con consenso se crea una sugerencia que los representantes
 * confirman con su voto: el taller no publica por sí solo.
 */
import type { PrismaClient } from "@prisma/client"
import { canEdit } from "@/lib/roles"
import { normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import { crearSugerencia, ErrorSugerencia, esRepresentante } from "./sugerencias"

type Db = PrismaClient

export const PAPELES = ["dinamizador", "hablante mayor", "representante", "comunero", "otro"] as const

/** Puede organizar talleres: editor/admin o representante vigente del territorio. */
export async function puedeOrganizar(db: Db, user: { id: string; role?: string | null }, territorioId: string) {
  return canEdit(user.role) || (await esRepresentante(db, user.id, territorioId))
}

export async function crearTaller(
  db: Db,
  user: { id: string; role?: string | null },
  p: { territorioId: string; fecha: string; lugar?: string; fichaIds?: string[] }
) {
  if (!p.territorioId || !p.fecha) throw new ErrorSugerencia("Faltan el territorio o la fecha")
  const fecha = new Date(p.fecha)
  if (Number.isNaN(fecha.getTime())) throw new ErrorSugerencia("Fecha no válida")
  if (!(await db.territorio.findUnique({ where: { id: p.territorioId } }))) throw new ErrorSugerencia("Territorio desconocido")
  if (!(await puedeOrganizar(db, user, p.territorioId)))
    throw new ErrorSugerencia("Solo los representantes del territorio o el equipo pueden organizar talleres", 403)
  const taller = await db.taller.create({
    data: { territorioId: p.territorioId, fecha, lugar: p.lugar?.trim().slice(0, 200) || null, moderadorId: user.id },
  })
  if (p.fichaIds?.length) await agregarFichas(db, user, taller.id, p.fichaIds)
  return taller
}

async function tallerEditable(db: Db, user: { id: string; role?: string | null }, tallerId: string) {
  const t = await db.taller.findUnique({ where: { id: tallerId } })
  if (!t) throw new ErrorSugerencia("El taller no existe", 404)
  if (!(await puedeOrganizar(db, user, t.territorioId))) throw new ErrorSugerencia("No puedes editar este taller", 403)
  return t
}

export async function agregarFichas(db: Db, user: { id: string; role?: string | null }, tallerId: string, fichaIds: string[]) {
  await tallerEditable(db, user, tallerId)
  const existentes = await db.ficha.findMany({ where: { id: { in: fichaIds } }, select: { id: true } })
  const validos = new Set(existentes.map((f) => f.id))
  const ultimo = await db.tallerFicha.aggregate({ where: { tallerId }, _max: { orden: true } })
  let orden = ultimo._max.orden ?? 0
  const r = await db.tallerFicha.createMany({
    data: [...new Set(fichaIds)].filter((id) => validos.has(id)).map((fichaId) => ({ tallerId, fichaId, orden: ++orden })),
    skipDuplicates: true,
  })
  return r.count
}

/**
 * Para empezar un taller: agrega `n` fichas que aún no tienen escritura de
 * este territorio, primero las que tienen ilustración y audio (más fáciles
 * de presentar).
 */
export async function agregarSugeridas(db: Db, user: { id: string; role?: string | null }, tallerId: string, n = 10) {
  const t = await tallerEditable(db, user, tallerId)
  const enAgenda = await db.tallerFicha.findMany({ where: { tallerId }, select: { fichaId: true } })
  const conEscritura = await db.escritura.findMany({
    where: { territorioId: t.territorioId, eliminadoEn: null, estado: { not: "RETIRADO" } },
    select: { fichaId: true },
  })
  const excluir = new Set([...enAgenda, ...conEscritura].map((x) => x.fichaId))
  const visibles = await db.ficha.findMany({
    where: { estado: { in: ["VALIDADO", "SEGUN_FUENTE"] }, eliminadoEn: null },
    select: { id: true },
  })
  const candidatas = visibles.map((f) => f.id).filter((id) => !excluir.has(id))
  if (!candidatas.length) return 0
  const words = await db.dictionaryWord.findMany({
    where: { id: { in: candidatas }, status: "PUBLISHED" },
    select: { id: true, audioUrl: true, illustrationUrl: true, spanish: true },
  })
  const puntaje = (w: (typeof words)[number]) => (w.illustrationUrl ? 2 : 0) + (w.audioUrl ? 1 : 0)
  const elegidas = words
    .sort((a, b) => puntaje(b) - puntaje(a) || a.spanish.localeCompare(b.spanish, "es"))
    .slice(0, Math.min(Math.max(n, 1), 50))
    .map((w) => w.id)
  return agregarFichas(db, user, tallerId, elegidas)
}

export async function agregarAsistente(
  db: Db,
  user: { id: string; role?: string | null },
  tallerId: string,
  p: { nombre: string; papel: string }
) {
  const t = await tallerEditable(db, user, tallerId)
  const nombre = p.nombre?.trim().slice(0, 120)
  if (!nombre) throw new ErrorSugerencia("Falta el nombre")
  const papel = (PAPELES as readonly string[]).includes(p.papel) ? p.papel : "otro"
  const persona =
    (await db.persona.findFirst({ where: { nombre, territorioId: t.territorioId } })) ??
    (await db.persona.create({ data: { nombre, territorioId: t.territorioId, pueblo: "Nasa" } }))
  await db.tallerAsistente.upsert({
    where: { tallerId_personaId: { tallerId, personaId: persona.id } },
    create: { tallerId, personaId: persona.id, papel },
    update: { papel },
  })
  return persona.id
}

export async function quitarAsistente(db: Db, user: { id: string; role?: string | null }, tallerId: string, personaId: string) {
  await tallerEditable(db, user, tallerId)
  await db.tallerAsistente.deleteMany({ where: { tallerId, personaId } })
}

export type NotasFicha = {
  notasHistoria?: string | null
  escrituraPropuesta?: string | null
  preguntasAbiertas?: string | null
  motivo?: string | null
  resultado?: "CONSENSO" | "SIN_CONSENSO" | "APLAZADA" | null
  retomarConFichaId?: string | null
}

const corto = (v: unknown, max = 4000) => (typeof v === "string" ? v.trim().slice(0, max) || null : v === null ? null : undefined)

/**
 * Guarda lo que se habló de una ficha. Si el resultado es CONSENSO y hay
 * escritura acordada, crea (una sola vez) la sugerencia para que los
 * representantes la confirmen votando.
 */
export async function guardarFicha(
  db: Db,
  user: { id: string; role?: string | null },
  tallerId: string,
  fichaId: string,
  n: NotasFicha
) {
  const t = await tallerEditable(db, user, tallerId)
  const tf = await db.tallerFicha.findUnique({ where: { tallerId_fichaId: { tallerId, fichaId } } })
  if (!tf) throw new ErrorSugerencia("Esa ficha no está en la agenda del taller", 404)
  const resultado = n.resultado === undefined ? undefined : n.resultado
  if (resultado && !["CONSENSO", "SIN_CONSENSO", "APLAZADA"].includes(resultado)) throw new ErrorSugerencia("Resultado no válido")
  if ((resultado === "SIN_CONSENSO" || resultado === "APLAZADA") && !(corto(n.motivo) ?? tf.motivo))
    throw new ErrorSugerencia("Anota por qué no hubo consenso o se aplazó")

  const escritura = corto(n.escrituraPropuesta, 200)
  let sugerenciaId = tf.sugerenciaId
  const escrituraFinal = escritura === undefined ? tf.escrituraPropuesta : escritura
  if (resultado === "CONSENSO") {
    if (!escrituraFinal) throw new ErrorSugerencia("Con consenso hay que anotar la escritura acordada")
    if (!sugerenciaId) {
      // La escritura que se acuerda es la de ESTE territorio: si la ficha ya
      // la tiene, se propone cambiarla (o confirmarla); si no, agregarla.
      // Nunca se toca la escritura de otro territorio.
      const propia = await db.escritura.findFirst({
        where: { fichaId, territorioId: t.territorioId, eliminadoEn: null, estado: { not: "RETIRADO" } },
        orderBy: [{ principal: "desc" }, { creadoEn: "asc" }],
      })
      const fechaTxt = t.fecha.toISOString().slice(0, 10)
      const comentario = `Consenso del taller del ${fechaTxt}${t.lugar ? ` en ${t.lugar}` : ""}.`
      const s = propia
        ? await crearSugerencia(
            db,
            { tipo: "CAMBIAR", elemento: "ESCRITURA", elementoId: propia.id, campo: "forma", valor: normalizaForma(escrituraFinal), comentario },
            user.id
          )
        : await crearSugerencia(
            db,
            { tipo: "AGREGAR_ESCRITURA", fichaId, territorioId: t.territorioId, forma: escrituraFinal, comentario },
            user.id
          )
      sugerenciaId = s.id
    }
  }
  return db.tallerFicha.update({
    where: { tallerId_fichaId: { tallerId, fichaId } },
    data: {
      notasHistoria: corto(n.notasHistoria),
      escrituraPropuesta: escritura,
      preguntasAbiertas: corto(n.preguntasAbiertas),
      motivo: corto(n.motivo),
      resultado,
      retomarConFichaId: corto(n.retomarConFichaId, 64),
      sugerenciaId,
    },
  })
}

export async function guardarActa(db: Db, user: { id: string; role?: string | null }, tallerId: string, acta: string) {
  await tallerEditable(db, user, tallerId)
  return db.taller.update({ where: { id: tallerId }, data: { acta: acta.slice(0, 20000) } })
}

export async function listarTalleres(db: Db, territorioId?: string | null) {
  const talleres = await db.taller.findMany({
    where: territorioId ? { territorioId } : {},
    orderBy: { fecha: "desc" },
    take: 100,
    include: { agenda: { select: { resultado: true } }, asistentes: { select: { personaId: true } } },
  })
  const terr = await db.territorio.findMany({ select: { id: true, corto: true } })
  const nombre = new Map(terr.map((t) => [t.id, t.corto]))
  return talleres.map((t) => ({
    id: t.id,
    territorioId: t.territorioId,
    territorio: nombre.get(t.territorioId) ?? t.territorioId,
    fecha: t.fecha,
    lugar: t.lugar,
    fichas: t.agenda.length,
    consenso: t.agenda.filter((a) => a.resultado === "CONSENSO").length,
    sinConsenso: t.agenda.filter((a) => a.resultado === "SIN_CONSENSO").length,
    aplazadas: t.agenda.filter((a) => a.resultado === "APLAZADA").length,
    asistentes: t.asistentes.length,
  }))
}

export async function detalleTaller(db: Db, user: { id: string; role?: string | null }, tallerId: string) {
  const t = await db.taller.findUnique({
    where: { id: tallerId },
    include: { agenda: { orderBy: { orden: "asc" } }, asistentes: true },
  })
  if (!t) return null
  const fichaIds = t.agenda.map((a) => a.fichaId)
  const [fichas, words, personas, sugerencias, territorio] = await Promise.all([
    db.ficha.findMany({
      where: { id: { in: fichaIds } },
      include: {
        categoria: { select: { nombre: true } },
        glosas: { where: { eliminadoEn: null }, orderBy: { principal: "desc" } },
        escrituras: { where: { eliminadoEn: null }, orderBy: { principal: "desc" }, include: { territorio: { select: { corto: true } } } },
      },
    }),
    db.dictionaryWord.findMany({ where: { id: { in: fichaIds } }, select: { id: true, audioUrl: true, illustrationUrl: true, culturalContext: true } }),
    db.persona.findMany({ where: { id: { in: t.asistentes.map((a) => a.personaId) } }, select: { id: true, nombre: true } }),
    db.sugerencia.findMany({
      where: { id: { in: t.agenda.map((a) => a.sugerenciaId).filter((x): x is string => !!x) } },
      select: { id: true, estado: true },
    }),
    db.territorio.findUnique({ where: { id: t.territorioId }, select: { corto: true, nombre: true } }),
  ])
  const fPorId = new Map(fichas.map((f) => [f.id, f]))
  const wPorId = new Map(words.map((w) => [w.id, w]))
  const pPorId = new Map(personas.map((p) => [p.id, p.nombre]))
  const sPorId = new Map(sugerencias.map((s) => [s.id, s.estado]))
  return {
    id: t.id,
    territorioId: t.territorioId,
    territorio,
    fecha: t.fecha,
    lugar: t.lugar,
    acta: t.acta,
    titulo: t.titulo,
    abierto: t.abierto,
    puedoEditar: await puedeOrganizar(db, user, t.territorioId),
    soyRepresentante: await esRepresentante(db, user.id, t.territorioId),
    asistentes: t.asistentes.map((a) => ({ personaId: a.personaId, nombre: pPorId.get(a.personaId) ?? "—", papel: a.papel })),
    agenda: t.agenda.map((a) => {
      const f = fPorId.get(a.fichaId)
      const w = wPorId.get(a.fichaId)
      return {
        fichaId: a.fichaId,
        orden: a.orden,
        nasaYuwe: f?.escrituras[0]?.forma ?? "",
        spanish: f?.glosas[0]?.texto ?? "",
        categoria: f?.categoria?.nombre ?? null,
        escrituras: (f?.escrituras ?? []).map((e) => ({ forma: e.forma, territorio: e.territorio?.corto ?? null })),
        // La escritura de ESTE territorio, si ya existe (si no, el consenso la agrega).
        formaTerritorio: f?.escrituras.find((e) => e.territorioId === t.territorioId && e.estado !== "RETIRADO")?.forma ?? null,
        notaCultural: f?.notaCultural ?? w?.culturalContext ?? null,
        audioUrl: w?.audioUrl ?? null,
        illustrationUrl: w?.illustrationUrl ?? null,
        notasHistoria: a.notasHistoria,
        escrituraPropuesta: a.escrituraPropuesta,
        preguntasAbiertas: a.preguntasAbiertas,
        motivo: a.motivo,
        resultado: a.resultado,
        retomarConFichaId: a.retomarConFichaId,
        sugerenciaId: a.sugerenciaId,
        sugerenciaEstado: a.sugerenciaId ? sPorId.get(a.sugerenciaId) ?? null : null,
      }
    }),
  }
}

/** Cambiar fecha o lugar de un taller. */
export async function editarTaller(db: Db, user: { id: string; role?: string | null }, tallerId: string, p: { fecha?: string; lugar?: string | null }) {
  await tallerEditable(db, user, tallerId)
  const data: { fecha?: Date; lugar?: string | null } = {}
  if (p.fecha) {
    const f = new Date(p.fecha)
    if (Number.isNaN(f.getTime())) throw new ErrorSugerencia("Fecha no válida")
    data.fecha = f
  }
  if (p.lugar !== undefined) data.lugar = p.lugar?.trim().slice(0, 200) || null
  return db.taller.update({ where: { id: tallerId }, data })
}

/**
 * Eliminar un taller (p. ej. uno de prueba). Solo admin. Las propuestas que
 * salieron de él siguen en la bandeja (son de la comunidad); sus votos
 * quedan, pero sin asociarse al taller. Queda una copia en la bitácora.
 */
export async function eliminarTaller(db: Db, user: { id: string; role?: string | null }, tallerId: string) {
  if (user.role !== "admin") throw new ErrorSugerencia("Solo un administrador puede eliminar talleres", 403)
  const t = await db.taller.findUnique({ where: { id: tallerId }, include: { agenda: true, asistentes: true } })
  if (!t) throw new ErrorSugerencia("El taller no existe", 404)
  await db.$transaction(async (tx) => {
    await tx.revision.updateMany({ where: { tallerId }, data: { tallerId: null } })
    await tx.auditLog.create({
      data: { action: "DELETE", entity: "Taller", entityId: tallerId, changes: JSON.stringify({ deleted: t }), userId: user.id },
    })
    await tx.taller.delete({ where: { id: tallerId } })
  })
}
