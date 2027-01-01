/**
 * Fuentes de PIIYAAK. Mientras la comunidad valida, cada escritura dice de
 * dónde viene:
 *  - S01: lo que Yovany Baicue escribe desde su propia habla (Kwẽe Zi'j),
 *    sus recuerdos y lo que escucha y le sugieren los comuneros.
 *  - S02: lo que PIIYAAK - YBC recopila de libros y cartillas para los
 *    demás territorios.
 * Las dos las sostiene el grupo de trabajo e investigación
 * «PIIYAAK - Kwe'w yuwe piiynxi yat», donde se harán la validación y la
 * escritura de las reglas gramaticales.
 */
import type { PrismaClient } from "@prisma/client"

export const GRUPO_PIIYAAK = "PIIYAAK - Kwe'w yuwe piiynxi yat"

export const FUENTES_PIIYAAK = [
  {
    id: "fuente-s01",
    codigo: "S01",
    nombre: "Conocimiento propio de Yovany Baicue",
    corto: "Propuesta PIIYAAK",
    tipo: "hablante",
    autor: `Yovany Baicue · ${GRUPO_PIIYAAK}`,
    territorioId: "wila",
    permisos:
      "Base de datos construida por Yovany Baicue según su habla, sus recuerdos y lo que escucha y le sugieren los comuneros de Kwẽe Zi'j. Pendiente de validación comunitaria.",
  },
  {
    id: "fuente-s02",
    codigo: "S02",
    nombre: "Recopilación de cartillas, libros y sitios web",
    corto: "Recopilación PIIYAAK",
    tipo: "recopilacion",
    autor: GRUPO_PIIYAAK,
    territorioId: null,
    permisos:
      "Formas tomadas de cartillas, libros y sitios web de cada territorio, recopiladas por PIIYAAK - YBC mientras se hace la validación comunitaria. En cada palabra se indica de cuál se tomó.",
  },
] as const

/** La base puede guardar el nombre viejo, con «(sin validar)»; esa nota ahora se explica en /fuentes. */
export const sinMarca = (t: string) => t.replace(/\s*\(sin validar\)/g, "")

/** Crea o actualiza las fuentes de PIIYAAK (idempotente). */
export async function asegurarFuentes(db: PrismaClient) {
  const out: { id: string; codigo: string; corto: string }[] = []
  for (const f of FUENTES_PIIYAAK) {
    const { id, ...datos } = f
    const r = await db.fuente.upsert({ where: { id }, create: { id, ...datos }, update: datos })
    out.push({ id: r.id, codigo: r.codigo, corto: r.corto })
  }
  return out
}

/** Texto público de una fuente (para el sello y la explicación en la ficha). */
/** Fuentes para la página pública /fuentes. */
export async function fuentesPublicas(db: PrismaClient) {
  const [fuentes, cuentas, conReferencia, territorios] = await Promise.all([
    db.fuente.findMany({ orderBy: { codigo: "asc" } }),
    db.escritura.groupBy({ by: ["fuenteId"], where: { eliminadoEn: null, estado: { in: ["VALIDADO", "SEGUN_FUENTE"] } }, _count: { _all: true } }),
    db.escritura.findMany({
      where: { eliminadoEn: null, fuenteId: { not: null }, origen: "FUENTE", principal: false },
      select: { fuenteId: true, rasgos: true },
      take: 5000,
    }),
    db.territorio.findMany({ select: { id: true, nombre: true } }).catch(() => [] as { id: string; nombre: string }[]),
  ])
  const nombreTerr = new Map(territorios.map((t) => [t.id, t.nombre]))
  // Obras y sitios de donde se tomaron las formas (sin la página).
  const obras = new Map<string, Map<string, number>>()
  for (const e of conReferencia) {
    const ref = (e.rasgos as { referencia?: string } | null)?.referencia?.trim()
    if (!ref || !e.fuenteId) continue
    const obra = /^https?:\/\//.test(ref) ? ref : ref.replace(/[,;]?\s*(p[áa]g(ina)?s?\.?|p\.)\s*[\d\s,–-]+$/i, "").trim()
    const m = obras.get(e.fuenteId) ?? new Map<string, number>()
    m.set(obra, (m.get(obra) ?? 0) + 1)
    obras.set(e.fuenteId, m)
  }
  // Catálogo de obras (fuentes hijas de S02): van dentro de S02.
  const catalogo = fuentes.filter((f) => f.tipo === "obra")
  const contar = (id: string) => cuentas.find((c) => c.fuenteId === id)?._count._all ?? 0
  return {
    grupo: GRUPO_PIIYAAK,
    fuentes: fuentes
      .filter((f) => f.tipo !== "obra")
      .map((f) => {
        const hijas = f.codigo === "S02" ? catalogo : []
        const deCatalogo = hijas.map((o) => ({
          codigo: o.codigo,
          obra: o.anio && !o.nombre.includes(`(${o.anio})`) ? `${o.nombre} (${o.anio})` : o.nombre,
          autor: o.autor,
          url: o.url,
          palabras: contar(o.id),
          enlace: Boolean(o.url),
          // Datos de la obra para el público: año, tipo, territorio y notas (edición, estado…).
          anio: o.anio,
          clase: o.licencia,
          territorio: o.territorioId ? (nombreTerr.get(o.territorioId) ?? null) : null,
          notas: o.permisos,
        }))
        const sueltas = [...(obras.get(f.id)?.entries() ?? [])].map(([obra, palabras]) => ({
          codigo: null as string | null,
          obra,
          autor: null as string | null,
          url: /^https?:\/\//.test(obra) ? obra : null,
          palabras,
          enlace: /^https?:\/\//.test(obra),
          anio: null as number | null,
          clase: null as string | null,
          territorio: null as string | null,
          notas: null as string | null,
        }))
        return {
          codigo: f.codigo,
          nombre: f.nombre,
          corto: sinMarca(f.corto),
          tipo: f.tipo,
          autor: f.autor,
          descripcion: f.permisos,
          url: f.url,
          escrituras: contar(f.id) + hijas.reduce((n, o) => n + contar(o.id), 0),
          obras: [...deCatalogo, ...sueltas].sort((a, b) => b.palabras - a.palabras),
        }
      }),
  }
}

export function explicacionFuente(f: { corto: string; nombre: string; permisos: string | null; autor: string | null } | null) {
  if (!f) return null
  return { corto: f.corto, nombre: f.nombre, detalle: f.permisos, grupo: f.autor }
}
