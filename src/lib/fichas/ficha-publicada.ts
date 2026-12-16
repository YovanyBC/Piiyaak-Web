/**
 * «Ficha publicada»: lo que leerán la web, la API y el paquete sin conexión
 * (fase 5). Solo incluye lo visible (VALIDADO o SEGUN_FUENTE). Conserva los
 * campos de hoy (`spanish`, `nasaYuwe`, `audioUrl`…) para que la app actual
 * siga funcionando sin cambios, y añade los nuevos.
 */
import type { Plan, PalabraOrigen } from "./migrar-palabras"
import { CATEGORIAS, FUENTE_INICIAL } from "./migrar-palabras"

export const VISIBLE = new Set(["VALIDADO", "SEGUN_FUENTE"])

export type FichaPublicadaDatos = {
  id: string
  codigo: string
  slug: string
  // Campos de hoy (compatibilidad con la web y la app actuales)
  spanish: string
  nasaYuwe: string
  category: string | null
  audioUrl: string | null
  illustrationUrl: string | null
  // Nuevos
  categoria: string | null
  glosas: { texto: string; principal: boolean }[]
  escrituras: {
    forma: string
    territorioId: string | null
    alfabeto: string
    rasgos: Record<string, string> | null
    estado: string
    fuente: { codigo: string; corto: string } | null
    audios: string[]
  }[]
  ilustracion: { url: string; credito: string | null; generadaIa: boolean } | null
  temas: string[]
  notaCultural: string | null
  prestamoLengua: string | null
}

export function construirPublicadas(plan: Plan, palabras: PalabraOrigen[]): FichaPublicadaDatos[] {
  const palabra = new Map(palabras.map((p) => [p.id, p]))
  const temaPorId = new Map(plan.temas.map((t) => [t.id, t]))
  const rutaTema = (id: string): string => {
    const t = temaPorId.get(id)
    if (!t) return ""
    return t.padreId ? `${rutaTema(t.padreId)} › ${t.nombre}` : t.nombre
  }
  const nombreCat = new Map(CATEGORIAS.map((c) => [c.id, c.nombre]))

  return plan.fichas
    .filter((f) => VISIBLE.has(f.estado))
    .map((f) => {
      const p = palabra.get(f.id)
      const glosas = plan.glosas
        .filter((g) => g.fichaId === f.id && VISIBLE.has(g.estado))
        .sort((a, b) => Number(b.principal) - Number(a.principal))
      const escrituras = plan.escrituras
        .filter((e) => e.fichaId === f.id && VISIBLE.has(e.estado))
        .sort((a, b) => Number(b.principal) - Number(a.principal))
        .map((e) => ({
          forma: e.forma,
          territorioId: e.territorioId,
          alfabeto: e.alfabeto,
          rasgos: e.rasgos,
          estado: e.estado,
          fuente: e.fuenteId === FUENTE_INICIAL.id ? { codigo: FUENTE_INICIAL.codigo, corto: FUENTE_INICIAL.corto } : null,
          audios: plan.audios.some((a) => a.escrituraId === e.id && VISIBLE.has(a.estado)) && p?.audioUrl ? [p.audioUrl] : [],
        }))
      const ilus = plan.ilustraciones.find((i) => i.fichaId === f.id && VISIBLE.has(i.estado))
      const audioUrl = escrituras[0]?.audios[0] ?? null
      return {
        id: f.id,
        codigo: f.codigo,
        slug: f.slug,
        spanish: glosas[0]?.texto ?? "",
        nasaYuwe: escrituras[0]?.forma ?? "",
        category: f.categoriaId,
        audioUrl,
        illustrationUrl: ilus && p?.illustrationUrl ? p.illustrationUrl : null,
        categoria: f.categoriaId ? nombreCat.get(f.categoriaId) ?? null : null,
        glosas: glosas.map((g) => ({ texto: g.texto, principal: g.principal })),
        escrituras,
        ilustracion:
          ilus && p?.illustrationUrl ? { url: p.illustrationUrl, credito: ilus.credito, generadaIa: ilus.generadaIa } : null,
        temas: plan.fichaTemas.filter((ft) => ft.fichaId === f.id).map((ft) => rutaTema(ft.temaId)),
        notaCultural: f.notaCultural,
        prestamoLengua: f.prestamoLengua,
      }
    })
}
