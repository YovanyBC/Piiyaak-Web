/**
 * Exploración por tema (público): árbol de temas con cuántas palabras
 * publicadas tiene cada uno, y las palabras de un tema (con sus subtemas).
 */
import type { PrismaClient } from "@prisma/client"

const PUBLICA = { status: "PUBLISHED" as const }

async function fichasVisibles(db: PrismaClient) {
  const ids = await db.dictionaryWord.findMany({ where: PUBLICA, select: { id: true } })
  return new Set(ids.map((w) => w.id))
}

export async function arbolTemas(db: PrismaClient) {
  const [temas, enlaces, visibles] = await Promise.all([
    db.tema.findMany({ select: { id: true, nombre: true, slug: true, padreId: true }, orderBy: { nombre: "asc" } }),
    db.fichaTema.findMany({ select: { fichaId: true, temaId: true } }),
    fichasVisibles(db),
  ])
  const porTema = new Map<string, Set<string>>()
  for (const e of enlaces) {
    if (!visibles.has(e.fichaId)) continue
    porTema.set(e.temaId, (porTema.get(e.temaId) ?? new Set()).add(e.fichaId))
  }
  const hijosDe = (id: string) => temas.filter((t) => t.padreId === id)
  const contar = (id: string) => {
    const s = new Set(porTema.get(id) ?? [])
    for (const h of hijosDe(id)) for (const f of porTema.get(h.id) ?? []) s.add(f)
    return s.size
  }
  return temas
    .filter((t) => !t.padreId)
    .map((t) => ({
      slug: t.slug,
      nombre: t.nombre,
      palabras: contar(t.id),
      subtemas: hijosDe(t.id)
        .map((h) => ({ slug: h.slug, nombre: h.nombre, palabras: porTema.get(h.id)?.size ?? 0 }))
        .filter((h) => h.palabras > 0),
    }))
    .filter((t) => t.palabras > 0)
}

export async function palabrasDeTema(db: PrismaClient, slug: string) {
  const tema = await db.tema.findUnique({ where: { slug }, select: { id: true, nombre: true, hijos: { select: { id: true } } } })
  if (!tema) return null
  const enlaces = await db.fichaTema.findMany({
    where: { temaId: { in: [tema.id, ...tema.hijos.map((h) => h.id)] } },
    select: { fichaId: true },
  })
  const palabras = await db.dictionaryWord.findMany({
    where: { ...PUBLICA, id: { in: [...new Set(enlaces.map((e) => e.fichaId))] } },
    select: { id: true, spanish: true, nasaYuwe: true, category: true, audioUrl: true, illustrationUrl: true },
    orderBy: { spanish: "asc" },
  })
  return { nombre: tema.nombre, palabras }
}
