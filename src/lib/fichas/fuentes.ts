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
    nombre: "Conocimiento propio del hablante Yovany Baicue",
    corto: "Conocimiento propio PIIYAAK - YBC",
    tipo: "hablante",
    autor: `Yovany Baicue · ${GRUPO_PIIYAAK}`,
    territorioId: "wila",
    permisos:
      "Base de datos construida por Yovany Baicue según su habla, sus recuerdos y lo que escucha y le sugieren los comuneros de Kwẽe Zi'j. Pendiente de validación comunitaria.",
  },
  {
    id: "fuente-s02",
    codigo: "S02",
    nombre: "Recopilación de libros y cartillas",
    corto: "Recopilado por PIIYAAK - YBC",
    tipo: "recopilacion",
    autor: GRUPO_PIIYAAK,
    territorioId: null,
    permisos:
      "Formas tomadas de libros y cartillas de cada territorio, recopiladas por PIIYAAK - YBC mientras se hace la validación comunitaria.",
  },
] as const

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
  const [fuentes, cuentas] = await Promise.all([
    db.fuente.findMany({ orderBy: { codigo: "asc" } }),
    db.escritura.groupBy({ by: ["fuenteId"], where: { eliminadoEn: null, estado: { in: ["VALIDADO", "SEGUN_FUENTE"] } }, _count: { _all: true } }),
  ])
  return {
    grupo: GRUPO_PIIYAAK,
    fuentes: fuentes.map((f) => ({
      codigo: f.codigo,
      nombre: f.nombre,
      corto: f.corto,
      tipo: f.tipo,
      autor: f.autor,
      descripcion: f.permisos,
      url: f.url,
      escrituras: cuentas.find((c) => c.fuenteId === f.id)?._count._all ?? 0,
    })),
  }
}

export function explicacionFuente(f: { corto: string; nombre: string; permisos: string | null; autor: string | null } | null) {
  if (!f) return null
  return { corto: f.corto, nombre: f.nombre, detalle: f.permisos, grupo: f.autor }
}
