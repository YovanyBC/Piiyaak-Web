import type { MetadataRoute } from "next"
import { db } from "@/lib/db"
import { EQUIPO } from "@/lib/equipo"

const BASE = "https://piiyaak.com"
export const revalidate = 3600

/** /sitemap.xml para Google Search Console: páginas, territorios, equipo y cada palabra publicada. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fijas = ["", "/diccionario", "/juegos", "/cursos", "/curso-udea", "/sonidos", "/homofonos", "/juegos/imagenes", "/juegos/homofonos", "/relatos", "/gramatica/piezas", "/gramatica/formar", "/gramatica/verbos", "/gramatica/territorios", "/parentesco", "/relatos/tupa-mama", "/territorios", "/fuentes", "/equipo", "/creditos", "/apoya", "/descargar", "/terminos", "/privacidad"].map(
    (p) => ({ url: `${BASE}${p}`, changeFrequency: "weekly" as const, priority: p === "" || p === "/diccionario" ? 1 : 0.6 })
  )
  const equipo = EQUIPO.map((p) => ({ url: `${BASE}/equipo/${p.slug}`, priority: 0.4 }))
  let territorios: MetadataRoute.Sitemap = []
  let palabras: MetadataRoute.Sitemap = []
  try {
    const t = await db.territorio.findMany({ where: { id: { not: "nd" } }, select: { id: true } })
    territorios = t.map((x) => ({ url: `${BASE}/territorios/${x.id}`, priority: 0.6 }))
    const w = await db.dictionaryWord.findMany({ where: { status: "PUBLISHED" }, select: { id: true, updatedAt: true } })
    palabras = w.map((x) => ({ url: `${BASE}/palabra/${x.id}`, lastModified: x.updatedAt, changeFrequency: "monthly" as const, priority: 0.7 }))
  } catch {
    // sin base de datos: solo las páginas fijas
  }
  return [...fijas, ...territorios, ...equipo, ...palabras]
}
