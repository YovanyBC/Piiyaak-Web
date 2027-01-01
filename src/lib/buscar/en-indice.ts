/**
 * Buscar en el índice de lo que hay dentro de las fichas. Sin base de datos:
 * la app usa una copia de este archivo para buscar sin conexión.
 */
import { claveBusqueda } from "@/lib/nasa-yuwe/normaliza"

export type TipoCoincidencia = "forma" | "conjugacion" | "ejemplo" | "contexto" | "escritura" | "traduccion"
export type Coincidencia = { tipo: TipoCoincidencia; texto: string; detalle: string | null }
export type EntradaIndice = Coincidencia & { fichaId: string; claves: string[] }
/** peso: 0.5 = es justo lo buscado; más alto = coincide menos. */
export type CoincidenciaConPeso = Coincidencia & { peso: number }

/** Pedazo del texto alrededor de lo buscado (sin cortar palabras). */
export function recorte(texto: string, clave: string, lado = 45): string {
  const palabras = texto.split(/\s+/)
  const i = Math.max(0, palabras.findIndex((p) => claveBusqueda(p).replace(/^[^\p{L}\p{N}]+/u, "").startsWith(clave.split(" ")[0]!)))
  let desde = i
  let hasta = i
  const largo = () => palabras.slice(desde, hasta + 1).join(" ").length
  while (desde > 0 && palabras.slice(desde, i).join(" ").length < lado) desde--
  while (hasta < palabras.length - 1 && largo() < lado * 2.4) hasta++
  return `${desde > 0 ? "…" : ""}${palabras.slice(desde, hasta + 1).join(" ")}${hasta < palabras.length - 1 ? "…" : ""}`
}

/** Peso de una entrada para lo buscado, o null si no coincide. */
function pesar(e: EntradaIndice, clave: string): number | null {
  if (e.tipo === "contexto") {
    if (clave.length < 3) return null
    // Solo al comienzo de una palabra: «sol» no trae «consolar».
    return new RegExp(`(^|[^\\p{L}\\p{N}])${clave.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "u").test(e.claves[0]!) ? 2.9 : null
  }
  const extra = e.tipo === "ejemplo" ? 0.1 : 0
  if (e.claves.includes(clave) || claveBusqueda(e.texto) === clave) return 0.5 + extra
  if (clave.length < 3) return null
  if (e.claves.some((k) => k.startsWith(clave) && (clave.includes(" ") || !k.includes(" ")))) return 2.5 + extra
  if (clave.includes(" ") && claveBusqueda(`${e.texto} ${e.detalle ?? ""}`).includes(clave)) return 2.5 + extra
  return clave.length > 3 && e.tipo !== "ejemplo" && e.claves[0]!.includes(clave) ? 2.7 : null
}

export function buscarEnIndice(indice: EntradaIndice[], query: string): Map<string, CoincidenciaConPeso[]> {
  const clave = claveBusqueda(query)
  const out = new Map<string, CoincidenciaConPeso[]>()
  if (clave.length < 2) return out
  for (const e of indice) {
    const peso = pesar(e, clave)
    if (peso === null) continue
    const texto = e.tipo === "contexto" ? recorte(e.texto, clave) : e.texto
    const lista = out.get(e.fichaId) ?? []
    // Una forma registrada y su ejemplo de una sola palabra dicen lo mismo.
    if (lista.some((x) => claveBusqueda(x.texto) === claveBusqueda(texto) && x.peso <= peso)) continue
    out.set(e.fichaId, [...lista, { tipo: e.tipo, texto, detalle: e.detalle, peso }])
  }
  for (const l of out.values()) l.sort((a, b) => a.peso - b.peso)
  return out
}
