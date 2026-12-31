/**
 * Tabla del panel: un concepto por fila y un territorio por columna, para ver
 * qué falta y completarlo. Aquí van los datos y los filtros (sin React).
 */
import type { PrismaClient } from "@prisma/client"

export type FormaTabla = { id: string; forma: string; audio: boolean; principal: boolean }
export type FilaTabla = {
  id: string
  codigo: string
  spanish: string
  /** Otras traducciones al español. */
  otras: string[]
  categoria: string | null
  /** territorioId → sus formas. */
  formas: Record<string, FormaTabla[]>
}

export async function tablaFichas(db: PrismaClient): Promise<FilaTabla[]> {
  const [palabras, fichas] = await Promise.all([
    db.dictionaryWord.findMany({ where: { status: { not: "ARCHIVED" } }, select: { id: true, spanish: true, category: true, audioUrl: true } }),
    db.ficha.findMany({
      where: { eliminadoEn: null, estado: { not: "RETIRADO" } },
      select: {
        id: true,
        codigo: true,
        glosas: { where: { eliminadoEn: null, principal: false, estado: { not: "RETIRADO" } }, select: { texto: true } },
        escrituras: {
          where: { eliminadoEn: null, estado: { not: "RETIRADO" } },
          orderBy: [{ principal: "desc" }, { creadoEn: "asc" }],
          select: { id: true, forma: true, territorioId: true, principal: true, audios: { where: { eliminadoEn: null }, select: { id: true }, take: 1 } },
        },
      },
    }),
  ])
  const porId = new Map(fichas.map((f) => [f.id, f] as const))
  return palabras
    .flatMap((w) => {
      const f = porId.get(w.id)
      if (!f) return []
      const formas: FilaTabla["formas"] = {}
      for (const e of f.escrituras) {
        const t = e.territorioId ?? "nd"
        ;(formas[t] ??= []).push({ id: e.id, forma: e.forma, principal: e.principal, audio: e.audios.length > 0 || (e.principal && !!w.audioUrl) })
      }
      return [{ id: w.id, codigo: f.codigo, spanish: w.spanish, otras: f.glosas.map((g) => g.texto), categoria: w.category || null, formas }]
    })
    .sort((a, b) => a.spanish.localeCompare(b.spanish, "es"))
}

export type Filtro = {
  q?: string
  /** "" = todas; "-" = sin categoría. */
  categoria?: string
  /** Territorios que deben faltar. */
  falta?: string[]
  /** Territorios que sí deben tener forma. */
  tiene?: string[]
  /** Solo filas con alguna forma sin audio en este territorio. */
  sinAudio?: string
}

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’´`ʼ‘]/g, "'")
    .toLowerCase()

const hay = (f: FilaTabla, t: string) => (f.formas[t]?.length ?? 0) > 0
export const categoriasDe = (c: string | null) => (c ?? "").split(",").map((x) => x.trim()).filter(Boolean)

export function filtrarTabla(filas: FilaTabla[], f: Filtro): FilaTabla[] {
  const q = fold(f.q?.trim() ?? "")
  return filas.filter(
    (x) =>
      (!q || [x.spanish, x.codigo, ...x.otras, ...Object.values(x.formas).flatMap((l) => l.map((e) => e.forma))].some((s) => fold(s).includes(q))) &&
      (!f.categoria || (f.categoria === "-" ? !x.categoria : categoriasDe(x.categoria).includes(f.categoria))) &&
      (f.falta ?? []).every((t) => !hay(x, t)) &&
      (f.tiene ?? []).every((t) => hay(x, t)) &&
      (!f.sinAudio || (hay(x, f.sinAudio) && !x.formas[f.sinAudio]!.some((e) => e.audio)))
  )
}

/** Cuántas fichas no tienen forma en cada territorio. */
export const contarVacios = (filas: FilaTabla[], territorios: string[]) =>
  Object.fromEntries(territorios.map((t) => [t, filas.filter((f) => !hay(f, t)).length] as const))

const celda = (s: string) => {
  // Una hoja de cálculo ejecuta lo que empieza por = + - @: se deja como texto.
  const v = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
  return /[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

/** Lista para Excel (con «;», como la abre Excel en español). */
export function aCsv(filas: FilaTabla[], territorios: { id: string; nombre: string }[], categoria: (c: string) => string): string {
  const cab = ["Código", "Español", "Categoría", ...territorios.map((t) => t.nombre)]
  const cuerpo = filas.map((f) => [f.codigo, f.spanish, categoriasDe(f.categoria).map(categoria).join(", "), ...territorios.map((t) => (f.formas[t.id] ?? []).map((e) => e.forma).join(" / "))])
  return "\uFEFF" + [cab, ...cuerpo].map((r) => r.map(celda).join(";")).join("\r\n")
}
