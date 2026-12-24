import type { PrismaClient } from "@prisma/client"
import { RELATOS } from "@/lib/relatos"

/**
 * Resumen ampliado del panel: cobertura de medios, territorios, fuentes,
 * comunidad, contenido y calidad de datos. Todo sobre lo publicado.
 */
export async function calcularResumen(db: PrismaClient) {
  const pub = { status: "PUBLISHED" as const }
  const hace7 = new Date(Date.now() - 7 * 864e5)

  const [publicadas, conAudio, conIlus, completas, ninguno] = await Promise.all([
    db.dictionaryWord.count({ where: pub }),
    db.dictionaryWord.count({ where: { ...pub, audioUrl: { not: null } } }),
    db.dictionaryWord.count({ where: { ...pub, illustrationUrl: { not: null } } }),
    db.dictionaryWord.count({ where: { ...pub, audioUrl: { not: null }, illustrationUrl: { not: null } } }),
    db.dictionaryWord.count({ where: { ...pub, audioUrl: null, illustrationUrl: null } }),
  ])

  // ── Territorios: fichas publicadas con forma propia, y con audio en esa forma.
  const palabras = await db.dictionaryWord.findMany({ where: pub, select: { id: true, audioUrl: true, category: true, spanish: true } })
  const idsPub = new Set(palabras.map((p) => p.id))
  const audioPalabra = new Set(palabras.filter((p) => p.audioUrl).map((p) => p.id))
  const [territorios, escrituras] = await Promise.all([
    db.territorio.findMany({ select: { id: true, nombre: true, corto: true, nombreNasa: true } }),
    db.escritura.findMany({
      where: { eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] } },
      select: {
        fichaId: true,
        territorioId: true,
        principal: true,
        fuenteId: true,
        _count: { select: { audios: { where: { eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] } } } } },
      },
    }),
  ])
  const activas = escrituras.filter((e) => idsPub.has(e.fichaId))
  const porTerr = new Map<string, { fichas: Set<string>; conAudio: Set<string> }>()
  for (const e of activas) {
    const t = e.territorioId ?? "nd"
    const r = porTerr.get(t) ?? { fichas: new Set(), conAudio: new Set() }
    r.fichas.add(e.fichaId)
    if (e._count.audios > 0 || (e.principal && audioPalabra.has(e.fichaId))) r.conAudio.add(e.fichaId)
    porTerr.set(t, r)
  }
  const nombreTerr = new Map<string, string>(territorios.map((t): [string, string] => [t.id, String(t.nombreNasa || t.corto || t.nombre)]))
  const porTerritorio = [...porTerr.entries()]
    .map(([id, r]) => ({ id, nombre: nombreTerr.get(id) ?? "Sin identificar", fichas: r.fichas.size, conAudio: r.conAudio.size }))
    .sort((a, b) => b.fichas - a.fichas)

  // ── Fuentes de las formas publicadas.
  const fuentes = await db.fuente.findMany({ select: { id: true, codigo: true, corto: true, nombre: true } })
  const fMap = new Map<string, { codigo: string; nombre: string }>(
    fuentes.map((f): [string, { codigo: string; nombre: string }] => [f.id, { codigo: String(f.codigo), nombre: String(f.nombre) }]),
  )
  const cuentaFuente = new Map<string, number>()
  for (const e of activas) cuentaFuente.set(e.fuenteId ?? "", (cuentaFuente.get(e.fuenteId ?? "") ?? 0) + 1)
  const porFuente = [...cuentaFuente.entries()]
    .map(([id, formas]) => {
      const f = fMap.get(id)
      return { id: id || "sin-fuente", codigo: f?.codigo ?? "—", nombre: f ? f.nombre : "Sin fuente · responsable PIIYAAK", formas }
    })
    .sort((a, b) => b.formas - a.formas)

  // ── Comunidad y revisión.
  const [sugerencias, audiosRevision, ilusRevision, borrados, miembros, usuarios, nuevos, roles] = await Promise.all([
    db.sugerencia.count({ where: { estado: { in: ["ABIERTA", "CAMBIOS_PEDIDOS"] } } }),
    db.audio.count({ where: { eliminadoEn: null, estado: { in: ["BORRADOR", "EN_REVISION"] } } }),
    db.ilustracion.count({ where: { eliminadoEn: null, estado: { in: ["BORRADOR", "EN_REVISION"] } } }),
    db.solicitudBorrado.count({ where: { resueltaEn: null } }),
    db.miembroTerritorio.groupBy({ by: ["rol"], where: { hasta: null }, _count: { _all: true } }),
    db.user.count(),
    db.user.count({ where: { createdAt: { gte: hace7 } } }),
    db.user.groupBy({ by: ["role"], _count: { _all: true } }),
  ])
  const rolCount = (r: string) => miembros.find((m) => m.rol === r)?._count._all ?? 0

  // ── Contenido.
  const [cursos, cursosPub, lecciones, sonidos, sonidosGrabados] = await Promise.all([
    db.course.count(),
    db.course.count({ where: { status: "PUBLISHED" } }),
    db.lesson.count({ where: { deletedAt: null } }),
    db.sonidoAlfabeto.count(),
    db.sonidoAlfabeto.count({ where: { audioUrl: { not: null } } }),
  ])

  // ── Calidad de datos.
  const sinCategoria = palabras.filter((p) => !p.category).length
  const sinTema = await db.ficha.count({ where: { id: { in: [...idsPub] }, temas: { none: {} } } })
  const porEspanol = new Map<string, number>()
  for (const p of palabras) {
    const k = p.spanish.trim().toLowerCase()
    porEspanol.set(k, (porEspanol.get(k) ?? 0) + 1)
  }
  const repetidas = [...porEspanol.entries()].filter(([, n]) => n > 1).map(([es, n]) => ({ es, n }))

  return {
    medios: { publicadas, conAudio, conIlus, completas, ninguno },
    porTerritorio,
    porFuente,
    comunidad: {
      sugerencias,
      audiosRevision,
      ilusRevision,
      borrados,
      colaboradores: rolCount("COLABORADOR"),
      representantes: rolCount("REPRESENTANTE"),
    },
    personas: { total: usuarios, nuevos7d: nuevos, porRol: roles.map((r) => ({ rol: r.role, n: r._count._all })) },
    contenido: { cursos, cursosPub, lecciones, relatos: RELATOS.length, sonidos, sonidosGrabados },
    calidad: { sinCategoria, sinTema, repetidas: repetidas.length, ejemplosRepetidas: repetidas.slice(0, 8) },
  }
}

export type Resumen = Awaited<ReturnType<typeof calcularResumen>>
