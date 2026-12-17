/**
 * Ajustes editoriales de clasificación sobre el modelo por conceptos:
 * categorías gramaticales, árbol de temas, alfabeto y retiro de duplicados.
 *
 * - Todo cambio a una ficha deja una nueva Version (antes / después / motivo).
 * - Retirar exige motivo y una ficha que se conserva: se archiva la palabra
 *   (no se borra), sus favoritas e historial pasan a la conservada y queda una
 *   Sugerencia RETIRAR registrada con el motivo. Cuando exista la votación
 *   comunitaria, los retiros pasarán por ella (75 % de los votos).
 */
import { marcasAjenas, slugify } from "../nasa-yuwe/normaliza"

export type NodoTema = { nombre: string; hijos?: string[] }

export type AjustesClasificacion = {
  categoriasNuevas?: { id: string; nombre: string }[]
  categorias?: { fichaId: string; categoriaId: string }[]
  temas?: { arbol: NodoTema[]; asignaciones: { fichaId: string; ruta: string[] }[] }
  recalcularAlfabeto?: boolean
  retirar?: { fichaId: string; conservarId: string; motivo: string }[]
}

export const temaId = (ruta: string[]) => `tema-${ruta.map(slugify).join("--")}`

/** Valida y arma la lista de filas de temas a partir del árbol. */
export function temasDelArbol(arbol: NodoTema[]) {
  const filas: { id: string; nombre: string; slug: string; padreId: string | null }[] = []
  for (const top of arbol) {
    const idTop = temaId([top.nombre])
    filas.push({ id: idTop, nombre: top.nombre, slug: slugify(top.nombre), padreId: null })
    for (const h of top.hijos ?? []) {
      filas.push({ id: temaId([top.nombre, h]), nombre: h, slug: `${slugify(top.nombre)}--${slugify(h)}`, padreId: idTop })
    }
  }
  return filas
}

export type Validacion = { errores: string[]; resumen: Record<string, number> }

export function validarAjustes(
  a: AjustesClasificacion,
  fichas: { id: string }[],
  categoriasExistentes: string[]
): Validacion {
  const errores: string[] = []
  const ids = new Set(fichas.map((f) => f.id))
  const cats = new Set([...categoriasExistentes, ...(a.categoriasNuevas ?? []).map((c) => c.id)])
  for (const c of a.categorias ?? []) {
    if (!ids.has(c.fichaId)) errores.push(`categoría: ficha inexistente ${c.fichaId}`)
    if (!cats.has(c.categoriaId)) errores.push(`categoría desconocida «${c.categoriaId}»`)
  }
  if (a.temas) {
    const temas = new Set(temasDelArbol(a.temas.arbol).map((t) => t.id))
    for (const as of a.temas.asignaciones) {
      if (!ids.has(as.fichaId)) errores.push(`tema: ficha inexistente ${as.fichaId}`)
      if (!temas.has(temaId(as.ruta))) errores.push(`tema fuera del árbol: ${as.ruta.join(" › ")}`)
    }
  }
  for (const r of a.retirar ?? []) {
    if (!r.motivo?.trim()) errores.push(`retirar ${r.fichaId}: falta el motivo`)
    if (!ids.has(r.fichaId) || !ids.has(r.conservarId)) errores.push(`retirar: ficha inexistente ${r.fichaId} / ${r.conservarId}`)
    if (r.fichaId === r.conservarId) errores.push(`retirar ${r.fichaId}: no puede conservarse a sí misma`)
  }
  return {
    errores,
    resumen: {
      categoriasNuevas: a.categoriasNuevas?.length ?? 0,
      categorias: a.categorias?.length ?? 0,
      temas: a.temas ? temasDelArbol(a.temas.arbol).length : 0,
      asignacionesTema: a.temas?.asignaciones.length ?? 0,
      retirar: a.retirar?.length ?? 0,
    },
  }
}

/** Territorios cuya variante marca la vocal nasal con tilde (ã ẽ ĩ ũ). */
export const NASAL_CON_TILDE = new Set(["wila"])

/**
 * Alfabeto de una forma según sus marcas y su territorio. En Wila la nasal
 * va con tilde; la diéresis es de otros territorios, así que una forma de
 * Wila con diéresis queda para revisión (¿es de otro territorio?).
 */
export function alfabetoDe(forma: string, territorioId?: string | null): string {
  if (marcasAjenas(forma).length) return "por_revisar"
  if (territorioId && NASAL_CON_TILDE.has(territorioId) && forma.normalize("NFD").includes("\u0308")) {
    return "por_revisar"
  }
  return "unificado"
}
