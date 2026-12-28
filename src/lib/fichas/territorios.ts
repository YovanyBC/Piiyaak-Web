/**
 * Territorios: cómo se nombran y qué se ha hecho en cada uno.
 *
 * Muchos territorios tienen un nombre en Nasa Yuwe y uno oficial, y la gente
 * los conoce además por otros nombres (p. ej. Kwẽe Zi'j = Resguardo Indígena
 * de Huila = Wila = Mesa de Caloto, su vereda principal). «Wila» es Huila
 * escrito en Nasa Yuwe y no debe confundirse con el departamento del Huila.
 *
 * Regla de nombre visible:
 *   con nombre en Nasa Yuwe → «Kwẽe Zi'j (Resguardo Indígena de Huila)»
 *   sin él                  → «Toribío (Cauca)»
 * `nombre` y `corto` se guardan ya calculados para que todas las pantallas
 * los muestren igual.
 */
import type { Prisma, PrismaClient } from "@prisma/client"
import { NASAL_CON_TILDE } from "./clasificacion"

export type IdentidadTerritorio = {
  nombreNasa?: string | null
  nombreOficial?: string | null
  otrosNombres?: string[] | null
  notaNombre?: string | null
  municipio?: string | null
  departamento?: string | null
  descripcion?: string | null
  lugar?: string | null // etiqueta de lugar: «Vxuu Beh Kiwe»
  lugarSub?: string | null // «Toribío, Cauca»
  tituloDiccionario?: string | null
  subtituloDiccionario?: string | null
  descripcionDiccionario?: string | null
  porcentajeAprobacion?: number
  minimoVotos?: number
}

const limpio = (v: unknown, max = 191) => (typeof v === "string" ? v.trim().slice(0, max) || null : null)

export function nombresVisibles(base: { corto: string }, t: IdentidadTerritorio): { nombre: string; corto: string } {
  const principal = t.nombreNasa?.trim() || t.nombreOficial?.trim() || base.corto
  const segundo = t.nombreNasa?.trim()
    ? t.nombreOficial?.trim() || t.departamento?.trim() || null
    : t.departamento?.trim() || null
  return {
    nombre: segundo && segundo !== principal ? `${principal} (${segundo})` : principal,
    corto: principal,
  }
}

function entero(v: unknown, min: number, max: number, k: string): Record<string, number> {
  const n = typeof v === "string" ? Number(v) : v
  return typeof n === "number" && Number.isInteger(n) && n >= min && n <= max ? { [k]: n } : {}
}

export function validarIdentidad(input: unknown): IdentidadTerritorio {
  const i = (input ?? {}) as Record<string, unknown>
  const otros = Array.isArray(i.otrosNombres)
    ? i.otrosNombres
    : typeof i.otrosNombres === "string"
      ? i.otrosNombres.split(/[;\n]/)
      : []
  return {
    nombreNasa: limpio(i.nombreNasa),
    nombreOficial: limpio(i.nombreOficial),
    otrosNombres: otros.map((x) => limpio(x, 120)).filter((x): x is string => !!x).slice(0, 12),
    notaNombre: limpio(i.notaNombre, 1000),
    municipio: limpio(i.municipio),
    departamento: limpio(i.departamento),
    descripcion: limpio(i.descripcion, 4000),
    lugar: limpio(i.lugar),
    lugarSub: limpio(i.lugarSub),
    tituloDiccionario: limpio(i.tituloDiccionario),
    subtituloDiccionario: limpio(i.subtituloDiccionario),
    descripcionDiccionario: limpio(i.descripcionDiccionario, 1000),
    ...entero(i.porcentajeAprobacion, 50, 100, "porcentajeAprobacion"),
    ...entero(i.minimoVotos, 1, 50, "minimoVotos"),
  }
}

export async function guardarIdentidad(db: PrismaClient, id: string, input: unknown, userId: string) {
  const t = await db.territorio.findUnique({ where: { id } })
  if (!t) return null
  const ident = validarIdentidad(input)
  const vis = nombresVisibles({ corto: t.corto }, ident)
  const antes = { nombre: t.nombre, corto: t.corto }
  const r = await db.territorio.update({
    where: { id },
    data: { ...ident, otrosNombres: (ident.otrosNombres ?? []) as Prisma.InputJsonValue, ...vis },
  })
  await db.auditLog.create({
    data: { action: "UPDATE", entity: "Territorio", entityId: id, changes: JSON.stringify({ antes, despues: { ...ident, ...vis } }), userId },
  })
  return r
}

/** Cómo marca las nasales cada territorio (lo dicho por el equipo). */
export function reglaNasales(territorioId: string) {
  return NASAL_CON_TILDE.has(territorioId)
    ? { marca: "tilde", ejemplo: "ã ẽ ĩ ũ", texto: "Las vocales nasales se escriben con tilde: ã ẽ ĩ ũ." }
    : { marca: "diéresis", ejemplo: "ä ë ï ü", texto: "Las vocales nasales se escriben con diéresis: ä ë ï ü." }
}

export const META_PRUEBA = 10

const VISIBLE = ["VALIDADO", "SEGUN_FUENTE"] as const

/**
 * Orden fijo de los territorios con más información; los demás van después
 * por nombre. Lo usan los selectores y la lista pública.
 */
export const ORDEN_TERRITORIOS = ["wila", "toribio", "tierradentro"]
export function ordenTerritorio(id: string): number {
  const i = ORDEN_TERRITORIOS.indexOf(id)
  return i === -1 ? ORDEN_TERRITORIOS.length : i
}

/**
 * Lista pública: identidad y avance de cada territorio. Solo los marcados
 * para mostrarse en el sitio (`publico`), salvo que se pidan todos (panel).
 */
export async function listarTerritorios(db: PrismaClient, { todos = false }: { todos?: boolean } = {}) {
  const [terrs0, porEstado, talleres, reps] = await Promise.all([
    db.territorio.findMany({ where: { id: { not: "nd" }, ...(todos ? {} : { publico: true }) }, orderBy: { nombre: "asc" } }),
    db.escritura.groupBy({ by: ["territorioId", "estado"], where: { eliminadoEn: null, estado: { in: [...VISIBLE] } }, _count: { _all: true } }),
    db.taller.groupBy({ by: ["territorioId"], _count: { _all: true } }),
    db.miembroTerritorio.groupBy({
      by: ["territorioId"],
      where: { rol: "REPRESENTANTE", desde: { lte: new Date() }, OR: [{ hasta: null }, { hasta: { gt: new Date() } }] },
      _count: { _all: true },
    }),
  ])
  const cuenta = (id: string, estado?: string) =>
    porEstado.filter((p) => p.territorioId === id && (!estado || p.estado === estado)).reduce((n, p) => n + p._count._all, 0)
  const terrs = [...terrs0].sort((a, b) => ordenTerritorio(a.id) - ordenTerritorio(b.id) || a.nombre.localeCompare(b.nombre, "es"))
  return terrs.map((t) => ({
    ...publicoBasico(t),
    publico: t.publico,
    palabras: cuenta(t.id),
    validadas: cuenta(t.id, "VALIDADO"),
    talleres: talleres.find((x) => x.territorioId === t.id)?._count._all ?? 0,
    representantes: reps.find((x) => x.territorioId === t.id)?._count._all ?? 0,
  }))
}

type TerritorioFila = Awaited<ReturnType<PrismaClient["territorio"]["findMany"]>>[number]

function publicoBasico(t: TerritorioFila) {
  return {
    id: t.id,
    nombre: t.nombre,
    corto: t.corto,
    nombreNasa: t.nombreNasa,
    nombreOficial: t.nombreOficial,
    otrosNombres: Array.isArray(t.otrosNombres) ? (t.otrosNombres as string[]) : [],
    notaNombre: t.notaNombre,
    municipio: t.municipio,
    departamento: t.departamento,
    descripcion: t.descripcion,
    lugar: t.lugar,
    lugarSub: t.lugarSub,
    tituloDiccionario: t.tituloDiccionario,
    subtituloDiccionario: t.subtituloDiccionario,
    descripcionDiccionario: t.descripcionDiccionario,
    porcentajeAprobacion: t.porcentajeAprobacion,
    minimoVotos: t.minimoVotos,
    nasales: reglaNasales(t.id),
  }
}

/** Página pública de un territorio: identidad, avance, palabras y talleres. */
export async function detalleTerritorio(db: PrismaClient, id: string) {
  const t = await db.territorio.findUnique({ where: { id } })
  if (!t) return null
  const ahora = new Date()
  const [escrituras, abiertas, talleres, representantes] = await Promise.all([
    db.escritura.findMany({
      where: { territorioId: id, eliminadoEn: null, estado: { in: [...VISIBLE] }, ficha: { estado: { in: [...VISIBLE] } } },
      select: { fichaId: true, forma: true, estado: true, principal: true, actualizadoEn: true },
      orderBy: [{ estado: "desc" }, { actualizadoEn: "desc" }],
      take: 600,
    }),
    db.sugerencia.count({ where: { territorioId: id, estado: "ABIERTA" } }),
    db.taller.findMany({
      where: { territorioId: id },
      orderBy: { fecha: "desc" },
      take: 20,
      include: { agenda: { select: { resultado: true } }, asistentes: { select: { personaId: true } } },
    }),
    db.miembroTerritorio.count({
      where: { territorioId: id, rol: "REPRESENTANTE", desde: { lte: ahora }, OR: [{ hasta: null }, { hasta: { gt: ahora } }] },
    }),
  ])
  const glosas = await db.glosa.findMany({
    where: { fichaId: { in: escrituras.map((e) => e.fichaId) }, principal: true },
    select: { fichaId: true, texto: true },
  })
  const es = new Map(glosas.map((g) => [g.fichaId, g.texto]))
  const validadas = escrituras.filter((e) => e.estado === "VALIDADO")
  // Fuentes de este territorio: las obras del catálogo asignadas a él y las
  // que ya tienen formas suyas en el diccionario.
  const porFuente = await db.escritura
    .groupBy({ by: ["fuenteId"], where: { territorioId: id, eliminadoEn: null, estado: { in: [...VISIBLE] }, fuenteId: { not: null } }, _count: { _all: true } })
    .catch(() => [] as { fuenteId: string | null; _count: { _all: number } }[])
  const fuentesFilas = await db.fuente
    .findMany({
      where: { OR: [{ territorioId: id }, { id: { in: porFuente.map((f) => f.fuenteId).filter((x): x is string => !!x) } }] },
      orderBy: { codigo: "asc" },
    })
    .catch(() => [])
  const fuentes = fuentesFilas.map((f) => ({
    codigo: f.codigo,
    nombre: f.tipo === "obra" ? f.nombre : f.corto,
    anio: f.anio,
    autor: f.autor,
    clase: f.tipo === "obra" ? f.licencia : null,
    notas: f.tipo === "obra" ? f.permisos : null,
    url: f.url,
    formas: porFuente.find((x) => x.fuenteId === f.id)?._count._all ?? 0,
  }))
  return {
    ...publicoBasico(t),
    avance: {
      palabras: escrituras.length,
      validadas: validadas.length,
      enVotacion: abiertas,
      representantes,
      meta: META_PRUEBA,
    },
    palabras: escrituras.map((e) => ({
      fichaId: e.fichaId,
      forma: e.forma,
      spanish: es.get(e.fichaId) ?? "",
      validada: e.estado === "VALIDADO",
    })),
    fuentes,
    talleres: talleres.map((x) => ({
      id: x.id,
      fecha: x.fecha,
      lugar: x.lugar,
      fichas: x.agenda.length,
      consenso: x.agenda.filter((a) => a.resultado === "CONSENSO").length,
      asistentes: x.asistentes.length,
    })),
  }
}
