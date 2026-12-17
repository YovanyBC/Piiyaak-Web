/** Textos y ayudas compartidos por las pantallas de revisión comunitaria. */

export type Contenido = Record<string, unknown>

const CAMPO: Record<string, string> = {
  forma: "Escritura en Nasa Yuwe",
  texto: "Traducción al español",
  categoriaId: "Categoría",
  notaCultural: "Nota cultural",
}

export const DECISION: Record<string, { texto: string; clase: string }> = {
  APROBAR: { texto: "A favor", clase: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  PEDIR_CAMBIOS: { texto: "Pide cambios", clase: "bg-amber-100 text-amber-800 border-amber-200" },
  RECHAZAR: { texto: "En contra", clase: "bg-rose-100 text-rose-800 border-rose-200" },
}

export const ESTADO: Record<string, string> = {
  ABIERTA: "En votación",
  CAMBIOS_PEDIDOS: "Cambios pedidos",
  APROBADA: "Aprobada y aplicada",
  RECHAZADA: "Rechazada",
  SUPERADA: "Superada por otra",
  RETIRADA_AUTOR: "Retirada por su autor",
}

const texto = (v: unknown) => (v === null || v === undefined || v === "" ? "(vacío)" : String(v))

/** Resumen corto de lo que propone una sugerencia. */
export function describe(tipo: string, c: Contenido): { titulo: string; antes?: string; despues?: string; nota?: string } {
  if (tipo === "CREAR" && c.forma)
    return { titulo: `Agregar la escritura de ${texto(c.territorio)}`, despues: texto(c.forma), nota: (c.comentario as string) || undefined }
  if (tipo === "CREAR")
    return { titulo: "Ficha nueva", despues: `${texto(c.nasaYuwe)} — ${texto(c.spanish)}`, nota: (c.comentario as string) || undefined }
  if (tipo === "RETIRAR") return { titulo: "Retirar la ficha del diccionario", nota: `Motivo: ${texto(c.motivo)}` }
  const campo = CAMPO[String(c.campo)] ?? String(c.campo)
  if (c.valor === c.antes) return { titulo: `${campo}: validar tal como está`, despues: texto(c.valor), nota: (c.comentario as string) || undefined }
  return { titulo: campo, antes: texto(c.antes), despues: texto(c.valor), nota: (c.comentario as string) || undefined }
}

export async function pedir<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error((data as { message?: string }).message || "Algo salió mal. Intenta de nuevo.")
  return data as T
}

export const fecha = (d: string | Date) =>
  new Date(d).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" })
