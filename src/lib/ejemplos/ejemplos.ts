/**
 * Ejemplos de uso: frases en Nasa Yuwe con su traducción, partidas en piezas
 * (palabras). Cada pieza puede estar enlazada a una ficha; así un ejemplo
 * aparece en todas las fichas de las palabras que contiene.
 *
 * - Lo que propone un colaborador queda EN_REVISION (no se ve en el sitio).
 * - Lo que publica el equipo queda SEGUN_FUENTE: visible como
 *   «Propuesta PIIYAAK (sin validar)» si es propio, o «Según la fuente».
 * - VALIDADO cuando la comunidad lo confirma. Nada se borra: se archiva (RETIRADO).
 */
import { Prisma, type PrismaClient } from "@prisma/client"
import { claveBusqueda, normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import { cargarDiccionario, completarPiezas, proponerVersiones } from "./piezas"
import { TEMA_TIERRADENTRO, piezaEn, tieneEquivalencias } from "@/lib/gramatica/equivalencias"
import { adaptarPalabra, type Segmento } from "./segmentar"

export const ESTADOS_VISIBLES = ["SEGUN_FUENTE", "VALIDADO"] as const
export const ESTADOS_EJEMPLO = ["EN_REVISION", "SEGUN_FUENTE", "VALIDADO", "CAMBIOS_PEDIDOS", "RETIRADO"] as const
export type EstadoEjemplo = (typeof ESTADOS_EJEMPLO)[number]

export class ErrorEjemplo extends Error {
  constructor(
    message: string,
    public status = 400
  ) {
    super(message)
  }
}

const PUNTUACION = /^[.,;:!?¡¿"“”«»()[\]…-]+|[.,;:!?¡¿"“”«»()[\]…-]+$/g

/** Parte la frase en palabras, sin signos de puntuación alrededor (el apóstrofo es letra). */
export function tokenizar(frase: string): string[] {
  return normalizaForma(frase)
    .split(/\s+/)
    .map((t) => t.replace(PUNTUACION, ""))
    .filter(Boolean)
}

const igual = (a: string, b: string) => normalizaForma(a).toLocaleLowerCase("es") === normalizaForma(b).toLocaleLowerCase("es")

type Candidata = { id: string; fichaId: string; forma: string; territorioId: string | null }

/**
 * Busca la ficha de cada palabra: misma forma (sin importar mayúsculas),
 * primero en el territorio del ejemplo y luego en cualquiera. Si hay varias
 * fichas posibles (homónimos como Uy = ver / encontrar) la deja sin enlazar
 * para que la revise una persona.
 */
export async function enlazarPiezas(db: PrismaClient, palabras: string[], territorioId: string | null) {
  const claves = [...new Set(palabras.map(claveBusqueda))]
  const filas: Candidata[] = claves.length
    ? await db.escritura.findMany({
        where: {
          formaBusqueda: { in: claves },
          eliminadoEn: null,
          estado: { notIn: ["RETIRADO", "RECHAZADO"] },
          ficha: { eliminadoEn: null },
        },
        select: { id: true, fichaId: true, forma: true, territorioId: true },
      })
    : []
  return palabras.map((texto) => {
    const mismas = filas.filter((f) => igual(f.forma, texto))
    const delTerr = mismas.filter((f) => f.territorioId === (territorioId ?? "wila"))
    const grupo = delTerr.length ? delTerr : mismas
    const fichas = [...new Set(grupo.map((f) => f.fichaId))]
    if (fichas.length !== 1) return { texto, fichaId: null as string | null, escrituraId: null as string | null }
    return { texto, fichaId: fichas[0]!, escrituraId: grupo.find((f) => f.fichaId === fichas[0])!.id }
  })
}

/**
 * Si el ejemplo se propone desde una ficha y ninguna palabra quedó enlazada a
 * ella (por ejemplo, está conjugada), se enlaza la palabra que más se le parece.
 */
export async function asegurarFicha(
  db: PrismaClient,
  piezas: { texto: string; fichaId: string | null; escrituraId: string | null }[],
  fichaId: string
) {
  if (piezas.some((p) => p.fichaId === fichaId)) return piezas
  const formas = await db.escritura.findMany({
    where: { fichaId, eliminadoEn: null },
    select: { id: true, formaBusqueda: true },
  })
  let mejor = -1
  let largo = 0
  let escrituraId: string | null = null
  piezas.forEach((p, i) => {
    if (p.fichaId) return
    const k = claveBusqueda(p.texto)
    for (const f of formas) {
      let n = 0
      while (n < k.length && n < f.formaBusqueda.length && k[n] === f.formaBusqueda[n]) n++
      if (n >= 2 && n > largo) {
        largo = n
        mejor = i
        escrituraId = f.id
      }
    }
  })
  if (mejor === -1) return piezas
  return piezas.map((p, i) => (i === mejor ? { ...p, fichaId, escrituraId } : p))
}

export type EntradaEjemplo = {
  lenta: string
  rapida?: string | null
  es: string
  territorioId?: string | null
  fuenteId?: string | null
  fichaId?: string | null
}

export function validarEntrada(body: unknown): EntradaEjemplo {
  const b = (body ?? {}) as Record<string, unknown>
  const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")
  const lenta = texto(b.lenta, 400)
  const es = texto(b.es, 400)
  if (!lenta) throw new ErrorEjemplo("Escribe la frase en Nasa Yuwe.")
  if (!es) throw new ErrorEjemplo("Escribe la traducción al español.")
  return {
    lenta,
    rapida: texto(b.rapida, 400) || null,
    es,
    territorioId: texto(b.territorioId, 40) || null,
    fuenteId: texto(b.fuenteId, 40) || null,
    fichaId: texto(b.fichaId, 40) || null,
  }
}

/** Crea el ejemplo con sus piezas enlazadas. */
export async function crearEjemplo(
  db: PrismaClient,
  e: EntradaEjemplo,
  opciones: { creadoPor: string; equipo: boolean }
) {
  const territorioId = e.territorioId ?? "wila"
  const dic = await cargarDiccionario(db)
  const v = proponerVersiones(normalizaForma(e.lenta), e.rapida ? normalizaForma(e.rapida) : null, dic, territorioId)
  // Las piezas se sacan de la forma hablada (cada palabra con sus sufijos); si no hay, de la separada.
  let base = await enlazarPiezas(db, tokenizar(v.rapida ?? v.lenta), territorioId)
  if (e.fichaId) base = await asegurarFicha(db, base, e.fichaId)
  let piezas = completarPiezas(base, dic, territorioId)
  if (e.fichaId && !piezas.some((p) => p.fichaId === e.fichaId)) piezas = completarPiezas(await asegurarFicha(db, piezas, e.fichaId), dic, territorioId)
  return db.ejemplo.create({
    data: {
      territorioId,
      lenta: v.lenta,
      rapida: v.rapida,
      es: e.es,
      fuenteId: e.fuenteId ?? null,
      origen: e.fuenteId ? "FUENTE" : opciones.equipo ? "PROPIO" : "COMUNIDAD",
      estado: opciones.equipo ? "SEGUN_FUENTE" : "EN_REVISION",
      creadoPor: opciones.creadoPor,
      piezas: {
        create: piezas.map((p, orden) => ({
          orden,
          texto: p.texto,
          fichaId: p.fichaId,
          escrituraId: p.escrituraId,
          segmentos: p.segmentos ?? undefined,
          morfemas: p.morfemas,
        })),
      },
    },
    select: { id: true, estado: true, lenta: true, rapida: true },
  })
}

export type SegmentoPublico = Segmento & { significado?: string | null; nombre?: string | null }
export type EjemploPublico = {
  id: string
  lenta: string
  rapida: string | null
  es: string
  territorio: string | null
  etiqueta: string
  estado?: string
  /** Texto mostrado en el territorio pedido, si se adaptó (solo cambian raíces). */
  adaptado: { lenta: string; rapida: string | null; territorio: string } | null
  piezas: { texto: string; fichaId: string | null; segmentos: SegmentoPublico[] | null }[]
}

const SELECT_PUBLICO = {
  id: true,
  lenta: true,
  rapida: true,
  es: true,
  estado: true,
  origen: true,
  plantilla: true,
  territorioId: true,
  piezas: { orderBy: { orden: "asc" as const }, select: { texto: true, fichaId: true, segmentos: true } },
}

type FilaPublica = {
  id: string
  lenta: string
  rapida: string | null
  es: string
  estado: string
  origen: string
  plantilla?: string | null
  territorioId: string | null
  piezas: { texto: string; fichaId: string | null; segmentos: unknown }[]
}

/** Mismo sufijo en dos territorios: mismo grupo y rasgo (las etiquetas cortas de Kwẽe Zi'j equivalen a las generales). */
const RASGOS: Record<string, string> = { "2P": "2P.ASER", "3P": "3P.PD.ASER", "3P-DESC": "3P.PE.ASER" }
const claveMorfema = (m: { grupo: string; rasgo: string }) => `${m.grupo}|${RASGOS[m.rasgo] ?? m.rasgo}`

/** Prepara los ejemplos para el sitio: etiqueta, significado de cada pieza y adaptación al territorio. */
async function publicar(db: PrismaClient, filas: FilaPublica[], territorio?: string | null): Promise<EjemploPublico[]> {
  const terrIds = [...new Set([...filas.map((f) => f.territorioId), territorio].filter((x): x is string => !!x))]
  const terrs = terrIds.length ? await db.territorio.findMany({ where: { id: { in: terrIds } }, select: { id: true, corto: true } }) : []
  const corto = new Map(terrs.map((t) => [t.id, t.corto]))
  const segs = (x: unknown) => (Array.isArray(x) ? (x as Segmento[]) : null)
  const morfIds = new Set<string>()
  const fichaIds = new Set<string>()
  for (const f of filas)
    for (const p of f.piezas) {
      if (p.fichaId) fichaIds.add(p.fichaId)
      for (const s of segs(p.segmentos) ?? []) {
        if (s.morfemaId) morfIds.add(s.morfemaId)
        if (s.fichaId) fichaIds.add(s.fichaId)
      }
    }
  const [morfs, fichas, formasTerr, morfsTerr] = await Promise.all([
    morfIds.size ? db.morfema.findMany({ where: { id: { in: [...morfIds] } }, select: { id: true, significado: true, forma: true, grupo: true, rasgo: true } }) : [],
    fichaIds.size
      ? db.glosa.findMany({
          where: { fichaId: { in: [...fichaIds] }, eliminadoEn: null },
          orderBy: [{ principal: "desc" }, { creadoEn: "asc" }],
          select: { fichaId: true, texto: true },
        })
      : [],
    territorio && fichaIds.size
      ? db.escritura.findMany({
          where: { fichaId: { in: [...fichaIds] }, territorioId: { in: terrIds }, eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] } },
          orderBy: [{ principal: "desc" }, { creadoEn: "asc" }],
          select: { fichaId: true, forma: true, territorioId: true },
        })
      : [],
    // Sufijos propios del territorio pedido (Tierradentro: yo = -thu).
    territorio && morfIds.size
      ? db.morfema.findMany({
          where: { territorioId: territorio, eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] } },
          select: { forma: true, formaCorta: true, grupo: true, rasgo: true },
        })
      : [],
  ])
  const sig = new Map<string, { significado: string }>((morfs as { id: string; significado: string }[]).map((m) => [m.id, m]))
  const esp = new Map<string, string>()
  for (const g of fichas) if (!esp.has(g.fichaId)) esp.set(g.fichaId, g.texto)
  const formaEn = new Map<string, string>()
  const origenDe = new Map<string, string[]>()
  for (const e of formasTerr) {
    if (e.territorioId === territorio) {
      if (!formaEn.has(e.fichaId)) formaEn.set(e.fichaId, e.forma)
    } else {
      const k = `${e.fichaId}|${e.territorioId}`
      origenDe.set(k, [...(origenDe.get(k) ?? []), e.forma])
    }
  }
  // Primero lo que el equipo cargó para ese territorio; si no, la tabla de equivalencias.
  const propios = new Map((morfsTerr as { forma: string; formaCorta: string | null; grupo: string; rasgo: string }[]).map((m) => [claveMorfema(m), m]))
  const claveDe = new Map((morfs as { id: string; grupo: string; rasgo: string }[]).map((m) => [m.id, m]))
  const morfemaEn = (id: string, ctx: { previo: string; antes: string | null }) => {
    const m = claveDe.get(id)
    if (!m || !territorio) return undefined
    const propio = propios.get(claveMorfema(m))
    if (propio) return propio.formaCorta && /[aeiouãẽĩõũ]$/i.test(ctx.previo) ? propio.formaCorta : propio.forma
    if (!tieneEquivalencias(territorio)) return undefined
    const antes = ctx.antes ? claveDe.get(ctx.antes) : null
    return piezaEn(`${m.grupo}|${m.rasgo}`, territorio, ctx.previo, antes ? `${antes.grupo}|${antes.rasgo}` : null)
  }
  const temaEn = (raiz: string, siguiente: string) => {
    if (territorio !== "tierradentro") return null
    const m = claveDe.get(siguiente)
    if (!m || !["PRES", "PROC", "INT"].includes(m.rasgo)) return null
    return TEMA_TIERRADENTRO[raiz.normalize("NFC").replace(/[’´`ʼ]/g, "'").toLocaleLowerCase("es")] ?? null
  }

  return filas.map((f) => {
    const piezas = f.piezas.map((p) => {
      const ss = segs(p.segmentos)
      return {
        texto: p.texto,
        fichaId: p.fichaId,
        segmentos: ss
          ? ss.map((s) => ({
              ...s,
              significado: s.morfemaId ? (sig.get(s.morfemaId)?.significado ?? null) : null,
              nombre: s.fichaId ? (esp.get(s.fichaId) ?? null) : null,
            }))
          : null,
      }
    })
    // Adaptación: si se pide otro territorio, cambia la raíz de cada palabra por su forma allí.
    let adaptado: EjemploPublico["adaptado"] = null
    if (territorio && f.territorioId && territorio !== f.territorioId) {
      let cambio = false
      let imposible = false
      const palabras = f.piezas.map((p) => {
        const ss = segs(p.segmentos) ?? (p.fichaId ? [{ texto: p.texto, tipo: "raiz" as const, fichaId: p.fichaId }] : [{ texto: p.texto, tipo: "desconocido" as const }])
        const r = adaptarPalabra(ss, {
          formaEn: (id) => formaEn.get(id) ?? null,
          origen: (id) => origenDe.get(`${id}|${f.territorioId}`) ?? [],
          morfemaEn,
          temaEn,
          raicesSolas: tieneEquivalencias(territorio),
        })
        if (r.adaptada) cambio = true
        if (r.imposible) imposible = true
        return r.texto
      })
      if (cambio && !imposible) adaptado = { lenta: palabras.join(" "), rapida: null, territorio: corto.get(territorio) ?? territorio }
    }
    return {
      id: f.id,
      lenta: f.lenta,
      rapida: f.rapida,
      es: f.es,
      territorio: f.territorioId ? (corto.get(f.territorioId) ?? null) : null,
      estado: f.estado,
      etiqueta:
        f.estado === "VALIDADO"
          ? "Validado por la comunidad"
          : f.plantilla === "motor"
            ? "Propuesta del motor de gramática (por revisar)"
            : f.origen === "FUENTE"
            ? "Según la fuente"
            : f.territorioId && f.territorioId !== "wila"
              ? "Recopilación PIIYAAK (sin validar)"
              : "Propuesta PIIYAAK (sin validar)",
      adaptado,
      piezas,
    }
  })
}

/** Ejemplos visibles que contienen la ficha (primero los validados). Con `territorio`, se adaptan. */
export async function ejemplosDeFicha(db: PrismaClient, fichaId: string, limite = 20, territorio?: string | null): Promise<EjemploPublico[]> {
  const filas = await db.ejemplo.findMany({
    where: { eliminadoEn: null, estado: { in: [...ESTADOS_VISIBLES] }, piezas: { some: { fichaId } } },
    orderBy: [{ estado: "desc" }, { creadoEn: "asc" }],
    take: limite,
    select: SELECT_PUBLICO,
  })
  return publicar(db, filas as FilaPublica[], territorio)
}

/** Ejemplos visibles que usan un sufijo o prefijo. */
export async function ejemplosDeMorfema(db: PrismaClient, morfemaId: string, limite = 10): Promise<EjemploPublico[]> {
  const filas = await db.ejemplo.findMany({
    where: { eliminadoEn: null, estado: { in: [...ESTADOS_VISIBLES] }, piezas: { some: { morfemas: { contains: morfemaId } } } },
    orderBy: [{ estado: "desc" }, { creadoEn: "asc" }],
    take: limite,
    select: SELECT_PUBLICO,
  })
  return publicar(db, filas as FilaPublica[])
}

/** Ejemplos para la revisión comunitaria (incluye los que están por revisar). */
export async function ejemplosParaRevision(
  db: PrismaClient,
  filtro: { estado?: string | null; q?: string | null; territorio?: string | null; id?: string | null }
): Promise<EjemploPublico[]> {
  const estados = filtro.estado === "VALIDADO" ? ["VALIDADO"] : filtro.estado === "todos" ? ["EN_REVISION", "SEGUN_FUENTE", "VALIDADO", "CAMBIOS_PEDIDOS"] : ["EN_REVISION", "SEGUN_FUENTE", "CAMBIOS_PEDIDOS"]
  const q = filtro.q?.trim()
  const filas = await db.ejemplo.findMany({
    where: {
      eliminadoEn: null,
      ...(filtro.id ? { id: filtro.id } : { estado: { in: estados as EstadoEjemplo[] } }),
      ...(filtro.territorio ? { territorioId: filtro.territorio } : {}),
      ...(q ? { OR: [{ lenta: { contains: q } }, { rapida: { contains: q } }, { es: { contains: q } }] } : {}),
    },
    orderBy: [{ creadoEn: "desc" }],
    take: 100,
    select: SELECT_PUBLICO,
  })
  return publicar(db, filas as FilaPublica[])
}

/** Bandeja del panel. */
export async function listarEjemplos(db: PrismaClient, filtro: { estado?: string | null; q?: string | null }) {
  const estado = (ESTADOS_EJEMPLO as readonly string[]).includes(filtro.estado ?? "") ? (filtro.estado as EstadoEjemplo) : null
  const q = filtro.q?.trim()
  return db.ejemplo.findMany({
    where: {
      eliminadoEn: null,
      ...(estado ? { estado } : { estado: { not: "RETIRADO" } }),
      ...(q ? { OR: [{ lenta: { contains: q } }, { es: { contains: q } }] } : {}),
    },
    orderBy: { creadoEn: "desc" },
    take: 200,
    select: {
      id: true,
      lenta: true,
      rapida: true,
      es: true,
      estado: true,
      origen: true,
      territorioId: true,
      creadoEn: true,
      piezas: {
        orderBy: { orden: "asc" },
        select: { orden: true, texto: true, fichaId: true, segmentos: true, ficha: { select: { id: true, codigo: true, glosas: { where: { principal: true, eliminadoEn: null }, take: 1, select: { texto: true } } } } },
      },
    },
  })
}

export type CambiosEjemplo = {
  lenta?: string
  rapida?: string | null
  es?: string
  territorioId?: string | null
  estado?: EstadoEjemplo
  /** Enlaces manuales: orden de la pieza → ficha (null = sin enlace). */
  enlaces?: { orden: number; fichaId: string | null }[]
  /** Piezas de una palabra corregidas a mano (raíz y sufijos). */
  segmentos?: { orden: number; segmentos: Segmento[] | null }[]
  /** Volver a analizar todas las palabras (conserva los enlaces puestos a mano). */
  reanalizar?: boolean
  /** Rehacer la versión separada a partir de la hablada. */
  regenerarSeparada?: boolean
}

/**
 * Edita un ejemplo. Si cambia la frase, se vuelven a partir las piezas y se
 * conservan los enlaces de las palabras que siguen igual.
 */
export async function editarEjemplo(db: PrismaClient, id: string, c: CambiosEjemplo) {
  const actual = await db.ejemplo.findFirst({
    where: { id, eliminadoEn: null },
    select: { id: true, lenta: true, rapida: true, territorioId: true, piezas: { orderBy: { orden: "asc" } } },
  })
  if (!actual) throw new ErrorEjemplo("No se encontró el ejemplo.", 404)
  if (c.regenerarSeparada && c.lenta === undefined && actual.rapida) {
    const dic = await cargarDiccionario(db, true)
    const v = proponerVersiones(actual.rapida, null, dic, c.territorioId ?? actual.territorioId)
    if (v.propuesta && v.rapida === actual.rapida) c = { ...c, lenta: v.lenta }
  }
  if (c.estado && !(ESTADOS_EJEMPLO as readonly string[]).includes(c.estado)) throw new ErrorEjemplo("Estado no válido.")
  const lenta = c.lenta !== undefined ? normalizaForma(c.lenta) : undefined
  if (lenta !== undefined && !lenta) throw new ErrorEjemplo("La frase no puede quedar vacía.")
  if (c.es !== undefined && !c.es.trim()) throw new ErrorEjemplo("La traducción no puede quedar vacía.")

  return db.$transaction(async (tx) => {
    await tx.ejemplo.update({
      where: { id },
      data: {
        ...(lenta !== undefined ? { lenta } : {}),
        ...(c.rapida !== undefined ? { rapida: c.rapida ? normalizaForma(c.rapida) : null } : {}),
        ...(c.es !== undefined ? { es: c.es.trim() } : {}),
        ...(c.territorioId !== undefined ? { territorioId: c.territorioId || "wila" } : {}),
        ...(c.estado ? { estado: c.estado } : {}),
      },
    })
    const rapidaNueva = c.rapida !== undefined ? (c.rapida ? normalizaForma(c.rapida) : null) : actual.rapida
    if ((lenta !== undefined && lenta !== actual.lenta) || rapidaNueva !== actual.rapida || c.reanalizar || c.regenerarSeparada) {
      const frase = rapidaNueva ?? lenta ?? actual.lenta
      const terr = c.territorioId ?? actual.territorioId
      const dic = await cargarDiccionario(db, true)
      const nuevas = completarPiezas(await enlazarPiezas(tx as unknown as PrismaClient, tokenizar(frase), terr), dic, terr)
      type Previa = { texto: string; fichaId: string | null; escrituraId: string | null }
      const previas = new Map<string, Previa>(
        (actual.piezas as Previa[]).map((p) => [normalizaForma(p.texto).toLocaleLowerCase("es"), p] as [string, Previa])
      )
      await tx.piezaFrase.deleteMany({ where: { ejemploId: id } })
      await tx.piezaFrase.createMany({
        data: nuevas.map((p, orden) => {
          const antes = previas.get(normalizaForma(p.texto).toLocaleLowerCase("es"))
          return {
            ejemploId: id,
            orden,
            texto: p.texto,
            fichaId: antes?.fichaId ?? p.fichaId,
            escrituraId: antes?.fichaId ? antes.escrituraId : p.escrituraId,
            segmentos: p.segmentos ?? undefined,
            morfemas: p.morfemas,
          }
        }),
      })
    }
    for (const e of c.enlaces ?? []) {
      await tx.piezaFrase.updateMany({
        where: { ejemploId: id, orden: e.orden },
        data: { fichaId: e.fichaId, escrituraId: null },
      })
    }
    for (const e of c.segmentos ?? []) {
      const lista = Array.isArray(e.segmentos) ? e.segmentos.slice(0, 12) : null
      const limpios = lista?.map((x) => ({
        texto: String(x.texto ?? "").slice(0, 60),
        tipo: x.tipo === "raiz" || x.tipo === "morfema" || x.tipo === "union" ? x.tipo : "desconocido",
        fichaId: x.fichaId ?? null,
        morfemaId: x.morfemaId ?? null,
      }))
      const ids = [...new Set((limpios ?? []).filter((x) => x.morfemaId).map((x) => x.morfemaId!))]
      const raiz = limpios?.find((x) => x.tipo === "raiz" && x.fichaId)
      await tx.piezaFrase.updateMany({
        where: { ejemploId: id, orden: e.orden },
        data: {
          segmentos: limpios ?? Prisma.DbNull,
          morfemas: ids.length ? ids.join(" ") : null,
          ...(raiz ? { fichaId: raiz.fichaId, escrituraId: null } : {}),
        },
      })
    }
    return { id }
  })
}
