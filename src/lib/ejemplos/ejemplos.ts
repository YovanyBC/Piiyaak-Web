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
import type { PrismaClient } from "@prisma/client"
import { claveBusqueda, normalizaForma } from "@/lib/nasa-yuwe/normaliza"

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
  let piezas = await enlazarPiezas(db, tokenizar(e.lenta), territorioId)
  if (e.fichaId) piezas = await asegurarFicha(db, piezas, e.fichaId)
  return db.ejemplo.create({
    data: {
      territorioId,
      lenta: normalizaForma(e.lenta),
      rapida: e.rapida ? normalizaForma(e.rapida) : null,
      es: e.es,
      fuenteId: e.fuenteId ?? null,
      origen: e.fuenteId ? "FUENTE" : opciones.equipo ? "PROPIO" : "COMUNIDAD",
      estado: opciones.equipo ? "SEGUN_FUENTE" : "EN_REVISION",
      creadoPor: opciones.creadoPor,
      piezas: { create: piezas.map((p, orden) => ({ orden, texto: p.texto, fichaId: p.fichaId, escrituraId: p.escrituraId })) },
    },
    select: { id: true, estado: true },
  })
}

export type EjemploPublico = {
  id: string
  lenta: string
  rapida: string | null
  es: string
  territorio: string | null
  etiqueta: string
  piezas: { texto: string; fichaId: string | null }[]
}

/** Ejemplos visibles que contienen la ficha (primero los validados). */
export async function ejemplosDeFicha(db: PrismaClient, fichaId: string, limite = 20): Promise<EjemploPublico[]> {
  const filas = await db.ejemplo.findMany({
    where: { eliminadoEn: null, estado: { in: [...ESTADOS_VISIBLES] }, piezas: { some: { fichaId } } },
    orderBy: [{ estado: "desc" }, { creadoEn: "asc" }],
    take: limite,
    select: {
      id: true,
      lenta: true,
      rapida: true,
      es: true,
      estado: true,
      origen: true,
      territorioId: true,
      piezas: { orderBy: { orden: "asc" }, select: { texto: true, fichaId: true } },
    },
  })
  const terrIds = [...new Set(filas.map((f) => f.territorioId).filter((x): x is string => !!x))]
  const terrs = terrIds.length
    ? await db.territorio.findMany({ where: { id: { in: terrIds } }, select: { id: true, corto: true } })
    : []
  const corto = new Map(terrs.map((t) => [t.id, t.corto]))
  return filas.map((f) => ({
    id: f.id,
    lenta: f.lenta,
    rapida: f.rapida,
    es: f.es,
    territorio: f.territorioId ? (corto.get(f.territorioId) ?? null) : null,
    etiqueta:
      f.estado === "VALIDADO"
        ? "Validado"
        : f.origen === "FUENTE"
          ? "Según la fuente"
          : f.territorioId && f.territorioId !== "wila"
            ? "Recopilación PIIYAAK (sin validar)"
            : "Propuesta PIIYAAK (sin validar)",
    piezas: f.piezas,
  }))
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
        select: { orden: true, texto: true, fichaId: true, ficha: { select: { id: true, codigo: true } } },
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
}

/**
 * Edita un ejemplo. Si cambia la frase, se vuelven a partir las piezas y se
 * conservan los enlaces de las palabras que siguen igual.
 */
export async function editarEjemplo(db: PrismaClient, id: string, c: CambiosEjemplo) {
  const actual = await db.ejemplo.findFirst({
    where: { id, eliminadoEn: null },
    select: { id: true, lenta: true, territorioId: true, piezas: { orderBy: { orden: "asc" } } },
  })
  if (!actual) throw new ErrorEjemplo("No se encontró el ejemplo.", 404)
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
    if (lenta !== undefined && lenta !== actual.lenta) {
      const nuevas = await enlazarPiezas(tx as unknown as PrismaClient, tokenizar(lenta), c.territorioId ?? actual.territorioId)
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
    return { id }
  })
}
