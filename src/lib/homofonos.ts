/**
 * Homófonos y parecidos: palabras que se escriben igual o casi igual pero
 * se pronuncian distinto (A'te «luna» / Ate «limpio»). La clave quita lo que
 * más cambia la pronunciación sin cambiar las letras: apóstrofo (corte
 * glotal), nasal (ã, ä), mayúsculas y vocales largas (aa → a).
 */
export type PalabraH = { id: string; spanish: string; nasaYuwe: string; audioUrl: string | null }

const NASALES: Record<string, string> = { ã: "a", ẽ: "e", ĩ: "i", ũ: "u", ä: "a", ë: "e", ï: "i", ü: "u" }

export function claveHomofono(forma: string): string {
  return forma
    .toLowerCase()
    .normalize("NFC")
    .replace(/[’'´`‘]/g, "")
    .replace(/[ãẽĩũäëïü]/g, (c) => NASALES[c] ?? c)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/(.)\1+/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
}

export type GrupoHomofono = { clave: string; igual: boolean; palabras: PalabraH[] }

/** Grupos de 2 o más palabras con significado distinto y la misma clave. */
export function agruparHomofonos(palabras: PalabraH[]): GrupoHomofono[] {
  const por = new Map<string, PalabraH[]>()
  for (const p of palabras) {
    const k = claveHomofono(p.nasaYuwe)
    if (k.length < 1) continue
    const l = por.get(k) ?? []
    l.push(p)
    por.set(k, l)
  }
  const grupos: GrupoHomofono[] = []
  for (const [clave, l] of por) {
    const significados = new Set(l.map((p) => p.spanish.trim().toLowerCase()))
    if (l.length < 2 || significados.size < 2) continue
    const formas = new Set(l.map((p) => p.nasaYuwe.trim().toLowerCase().replace(/[’´]/g, "'")))
    grupos.push({ clave, igual: formas.size === 1, palabras: [...l].sort((a, b) => a.nasaYuwe.localeCompare(b.nasaYuwe, "es")) })
  }
  return grupos.sort((a, b) => a.clave.localeCompare(b.clave, "es"))
}
