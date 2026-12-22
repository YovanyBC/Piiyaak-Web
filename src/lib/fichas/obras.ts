/**
 * Catálogo de obras consultadas (cartillas, libros, sitios web). Cada obra se
 * registra UNA vez como fuente hija de S02 (código S02-01, S02-02…, tipo
 * "obra") y en cada escritura solo se guarda el detalle: la página o el
 * enlace exacto (rasgos.referencia). El público ve el mismo sello de S02
 * («Recopilación PIIYAAK (sin validar)») y la obra con su página.
 */
import type { Prisma, PrismaClient } from "@prisma/client"
import { FUENTES_PIIYAAK } from "./fuentes"

const S02 = FUENTES_PIIYAAK[1]
export const TIPOS_OBRA = ["libro", "cartilla", "sitio", "documento", "otro"] as const
export type TipoObra = (typeof TIPOS_OBRA)[number]

export type DatosObra = {
  nombre: string
  autor?: string | null
  anio?: number | null
  url?: string | null
  territorioId?: string | null
  clase?: TipoObra | null
  notas?: string | null
}

export function validarObra(d: Partial<DatosObra>): { ok: true; datos: DatosObra } | { ok: false; error: string } {
  const nombre = (d.nombre ?? "").trim()
  if (nombre.length < 3) return { ok: false, error: "El título de la obra es obligatorio." }
  if (nombre.length > 200) return { ok: false, error: "El título es demasiado largo." }
  const anio = d.anio == null || (d.anio as unknown) === "" ? null : Number(d.anio)
  if (anio !== null && (!Number.isInteger(anio) || anio < 1500 || anio > 2100)) return { ok: false, error: "Año no válido." }
  const url = d.url?.trim() || null
  if (url && !/^https?:\/\//.test(url)) return { ok: false, error: "El enlace debe empezar por http:// o https://" }
  const clase = d.clase && (TIPOS_OBRA as readonly string[]).includes(d.clase) ? d.clase : null
  return {
    ok: true,
    datos: {
      nombre,
      autor: d.autor?.trim() || null,
      anio,
      url,
      territorioId: d.territorioId || null,
      clase,
      notas: d.notas?.trim() || null,
    },
  }
}

/** Texto con que se cita la obra: «Título (2005)». */
export function citaObra(o: { nombre: string; anio: number | null }) {
  return o.anio && !o.nombre.includes(`(${o.anio})`) ? `${o.nombre} (${o.anio})` : o.nombre
}

async function siguienteCodigo(db: PrismaClient | Prisma.TransactionClient) {
  const existentes = await db.fuente.findMany({ where: { codigo: { startsWith: "S02-" } }, select: { codigo: true } })
  const n = existentes.reduce((m, f) => Math.max(m, Number(f.codigo.slice(4)) || 0), 0) + 1
  return `S02-${String(n).padStart(2, "0")}`
}

function filaFuente(d: DatosObra) {
  return {
    nombre: d.nombre,
    corto: S02.corto,
    tipo: "obra",
    autor: d.autor ?? null,
    anio: d.anio ?? null,
    url: d.url ?? null,
    territorioId: d.territorioId ?? null,
    licencia: d.clase ?? null, // clase de obra (libro, cartilla, sitio…)
    permisos: d.notas ?? null,
  }
}

export async function listarObras(db: PrismaClient) {
  const [obras, cuentas] = await Promise.all([
    db.fuente.findMany({ where: { tipo: "obra" }, orderBy: { codigo: "asc" } }),
    db.escritura.groupBy({ by: ["fuenteId"], where: { eliminadoEn: null }, _count: { _all: true } }),
  ])
  return obras.map((o) => ({
    id: o.id,
    codigo: o.codigo,
    nombre: o.nombre,
    autor: o.autor,
    anio: o.anio,
    url: o.url,
    territorioId: o.territorioId,
    clase: o.licencia,
    notas: o.permisos,
    palabras: cuentas.find((c) => c.fuenteId === o.id)?._count._all ?? 0,
  }))
}

export async function crearObra(db: PrismaClient, d: DatosObra) {
  const codigo = await siguienteCodigo(db)
  return db.fuente.create({ data: { codigo, ...filaFuente(d) } })
}

export async function editarObra(db: PrismaClient, id: string, d: DatosObra) {
  const o = await db.fuente.findUnique({ where: { id } })
  if (!o || o.tipo !== "obra") return null
  return db.fuente.update({ where: { id }, data: filaFuente(d) })
}

// ── Paso de las referencias de texto libre al catálogo ──────────────────

const RE_PAGINA = /[,;.]?\s*((?:p[áa]g(?:ina)?s?\.?|pp?\.)\s*\d[\d\s,–-]*)\.?\s*$/i

/** «Diccionario Nasa Yuwe Castellano (2005), p. 45» → obra, año y página. */
export function partirReferencia(ref: string): { obra: string; anio: number | null; detalle: string | null } {
  const limpio = ref.trim()
  if (/^https?:\/\//.test(limpio)) {
    let host = limpio
    try {
      host = new URL(limpio).hostname.replace(/^www\./, "")
    } catch {}
    return { obra: host, anio: null, detalle: limpio }
  }
  const m = limpio.match(RE_PAGINA)
  const sinPagina = m ? limpio.slice(0, m.index).trim() : limpio
  const anio = Number(sinPagina.match(/(?:\((\d{4})\)|,\s*(\d{4}))\s*$/)?.slice(1).find(Boolean)) || null
  const obra = sinPagina.replace(/\s*(?:\(\d{4}\)|,\s*\d{4})\s*$/, "").trim()
  return { obra, anio, detalle: m ? m[1]!.trim() : null }
}

const clave = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()

/**
 * Agrupa las escrituras de S02 con referencia escrita a mano en obras del
 * catálogo. Con aplicar=false solo devuelve el plan (qué obras se crearían y
 * cuántas palabras pasan a cada una). El año de la obra es el primero que
 * aparezca; se puede corregir después en el catálogo.
 */
export async function migrarReferencias(db: PrismaClient, aplicar: boolean, unir: Record<string, string> = {}) {
  // «unir»: nombres escritos de otra manera que son la misma obra
  // ({ "Ptüuse'nxi ya'ja": "Pthüuse'nxi ya'ja" }).
  const alias = new Map(Object.entries(unir).map(([de, a]) => [clave(de), a]))
  const escrituras = await db.escritura.findMany({
    where: { eliminadoEn: null, fuenteId: S02.id },
    select: { id: true, rasgos: true },
  })
  const obras = await db.fuente.findMany({ where: { tipo: "obra" } })
  const porClave = new Map(obras.map((o) => [clave(o.nombre), o]))
  const plan = new Map<string, { obra: string; anio: number | null; url: string | null; existente: string | null; escrituras: { id: string; detalle: string | null; rasgos: Record<string, unknown> }[] }>()
  for (const e of escrituras) {
    const rasgos = (e.rasgos ?? {}) as Record<string, unknown>
    const ref = typeof rasgos.referencia === "string" ? rasgos.referencia : ""
    if (!ref.trim()) continue
    const p = partirReferencia(ref)
    if (!p.obra) continue // solo página: ya está en su obra
    if (alias.has(clave(p.obra))) p.obra = alias.get(clave(p.obra))!
    const k = clave(p.obra)
    const item = plan.get(k) ?? {
      obra: p.obra,
      anio: p.anio,
      url: /^https?:\/\//.test(ref.trim()) ? `https://${p.obra}` : null,
      existente: porClave.get(k)?.id ?? null,
      escrituras: [],
    }
    if (!item.anio && p.anio) item.anio = p.anio
    item.escrituras.push({ id: e.id, detalle: p.detalle, rasgos })
    plan.set(k, item)
  }
  const resumen = [...plan.values()].map((p) => ({ obra: citaObra({ nombre: p.obra, anio: p.anio }), nueva: !p.existente, palabras: p.escrituras.length }))
  if (!aplicar) return { aplicado: false, obras: resumen }
  for (const p of plan.values()) {
    const obraId =
      p.existente ?? (await crearObra(db, { nombre: p.obra, anio: p.anio, url: p.url, clase: p.url ? "sitio" : null })).id
    for (const e of p.escrituras) {
      const { referencia: _r, ...resto } = e.rasgos
      void _r
      const rasgos = e.detalle ? { ...resto, referencia: e.detalle } : resto
      await db.escritura.update({
        where: { id: e.id },
        // {} (y no undefined): undefined dejaría la referencia vieja escrita.
        data: { fuenteId: obraId, rasgos: rasgos as Prisma.InputJsonValue },
      })
    }
  }
  return { aplicado: true, obras: resumen }
}
