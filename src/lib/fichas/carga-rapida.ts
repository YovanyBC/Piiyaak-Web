/**
 * Carga rápida de formas por territorio (p. ej. pasar la cartilla impresa
 * de Toribío): buscar la ficha por el español y sugerir formas que ya
 * existen y empiezan igual.
 */
import type { PrismaClient } from "@prisma/client"
import { claveBusqueda } from "@/lib/nasa-yuwe/normaliza"

const VIVA = { eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] as ("RETIRADO" | "RECHAZADO")[] } }

export async function buscarFichasPorEspanol(db: PrismaClient, q: string, territorioId: string) {
  const k = claveBusqueda(q)
  if (!k) return []
  const glosas = await db.glosa.findMany({
    where: { textoBusqueda: { contains: k }, eliminadoEn: null, estado: { not: "RETIRADO" } },
    select: { fichaId: true, texto: true, textoBusqueda: true, principal: true },
    take: 60,
  })
  const ids = [...new Set(glosas.map((g) => g.fichaId))]
  if (!ids.length) return []
  const [palabras, escrituras] = await Promise.all([
    db.dictionaryWord.findMany({ where: { id: { in: ids }, status: "PUBLISHED" }, select: { id: true, spanish: true, nasaYuwe: true } }),
    db.escritura.findMany({ where: { fichaId: { in: ids }, territorioId, ...VIVA }, select: { id: true, fichaId: true, forma: true } }),
  ])
  const enTerr = new Map<string, { id: string; forma: string }[]>()
  for (const e of escrituras) enTerr.set(e.fichaId, [...(enTerr.get(e.fichaId) ?? []), { id: e.id, forma: e.forma }])
  const rango = (id: string) => {
    const g = glosas.filter((x) => x.fichaId === id)
    if (g.some((x) => x.textoBusqueda === k)) return 0
    if (g.some((x) => x.textoBusqueda.startsWith(k))) return 1
    return 2
  }
  return palabras
    .map((p) => ({
      id: p.id,
      spanish: p.spanish,
      nasaYuwe: p.nasaYuwe,
      otros: glosas.filter((g) => g.fichaId === p.id && !g.principal).map((g) => g.texto),
      enTerritorio: enTerr.get(p.id) ?? [],
    }))
    .sort((a, b) => rango(a.id) - rango(b.id) || a.spanish.length - b.spanish.length)
    .slice(0, 8)
}

/** Formas que ya existen y empiezan igual; primero las del territorio. */
export async function sugerirFormas(db: PrismaClient, prefijo: string, territorioId: string) {
  const k = claveBusqueda(prefijo)
  if (!k) return []
  const filas = await db.escritura.findMany({
    where: { formaBusqueda: { startsWith: k }, ...VIVA },
    select: { forma: true, territorioId: true },
    take: 200,
  })
  const vistas = new Map<string, { forma: string; delTerritorio: boolean }>()
  for (const f of filas) {
    const clave = f.forma.toLocaleLowerCase("es")
    const prev = vistas.get(clave)
    const del = f.territorioId === territorioId
    if (!prev || (del && !prev.delTerritorio)) vistas.set(clave, { forma: f.forma, delTerritorio: del })
  }
  return [...vistas.values()]
    .sort((a, b) => Number(b.delTerritorio) - Number(a.delTerritorio) || a.forma.length - b.forma.length || a.forma.localeCompare(b.forma, "es"))
    .slice(0, 8)
}
