/**
 * Compara una palabra de otra fuente con las fichas de PIIYAAK. Es una ayuda
 * para revisar: decide la persona, no la comparación.
 */
import { claveBusqueda, normalizaForma } from "@/lib/nasa-yuwe/normaliza"

export type Resultado = "IGUAL" | "MARCA" | "OTRA_FORMA" | "OTRO_ESPANOL" | "NUEVA" | "SIN_ESPANOL"
export type FichaParaComparar = { id: string; espanol: string[]; formas: { forma: string; territorioId: string | null }[] }

/** ä y ã marcan la misma nasal; el guion final de los verbos del diccionario no cuenta. */
export const claveEstricta = (t: string) =>
  normalizaForma(t).toLocaleLowerCase("es").normalize("NFD").replace(/\u0308/g, "\u0303").normalize("NFC").replace(/[-.\s]+$/g, "").replace(/\s+/g, " ").trim()

const formasDe = (t: string) => t.split(/[,/]/).map((x) => x.trim().replace(/[-.]+$/, "")).filter(Boolean)

/** «Los conejos; conejo» → conejos, conejo. */
export function clavesEspanol(t: string): Set<string> {
  const out = new Set<string>()
  for (const p of t.replace(/\(.*?\)/g, " ").split(/[,;/.]| o | y /)) {
    const k = claveBusqueda(p).replace(/[^a-z ]/g, "").trim().replace(/^(el|la|los|las|un|una) /, "")
    if (k.length < 2) continue
    out.add(k)
    if (k.endsWith("s")) out.add(k.slice(0, -1))
    if (k.endsWith("es")) out.add(k.slice(0, -2))
  }
  return out
}

export function indiceParaComparar(fichas: FichaParaComparar[]) {
  const es = new Map<string, Set<string>>()
  const estricta = new Map<string, Set<string>>()
  const floja = new Map<string, Set<string>>()
  const pon = (m: Map<string, Set<string>>, k: string, id: string) => void (k && (m.get(k) ?? m.set(k, new Set()).get(k)!).add(id))
  for (const f of fichas) {
    for (const t of f.espanol) for (const k of clavesEspanol(t)) pon(es, k, f.id)
    for (const x of f.formas.flatMap((e) => formasDe(e.forma))) {
      pon(estricta, claveEstricta(x), f.id)
      pon(floja, claveBusqueda(x).replace(/[^a-z]/g, ""), f.id)
    }
  }
  const busca = (m: Map<string, Set<string>>, ks: Iterable<string>) => new Set([...ks].flatMap((k) => [...(m.get(k) ?? [])]))
  return (e: { forma: string; espanol: string }): { resultado: Resultado; fichas: string[] } => {
    const fs = formasDe(e.forma)
    const porForma = busca(estricta, fs.map(claveEstricta))
    const porEs = busca(es, clavesEspanol(e.espanol))
    const r = (resultado: Resultado, ids: Iterable<string>) => ({ resultado, fichas: [...ids].slice(0, 4) })
    if (!e.espanol.trim() || /por registrar/i.test(e.espanol)) return r("SIN_ESPANOL", porForma)
    const ambas = [...porEs].filter((id) => porForma.has(id))
    if (ambas.length) return r("IGUAL", ambas)
    const casi = busca(floja, fs.map((x) => claveBusqueda(x).replace(/[^a-z]/g, "")))
    const marca = [...porEs].filter((id) => casi.has(id))
    if (marca.length) return r("MARCA", marca)
    if (porEs.size) return r("OTRA_FORMA", porEs)
    if (porForma.size) return r("OTRO_ESPANOL", porForma)
    return r("NUEVA", [])
  }
}
