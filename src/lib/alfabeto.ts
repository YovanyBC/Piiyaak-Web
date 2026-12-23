/**
 * Alfabeto unificado del Nasa Yuwe (ortografía normalizada que usan las
 * comunidades y las escuelas), según la Gramática descriptiva básica del
 * Nasa Yuwe (Rocío Nieves Oviedo), tablas 4–6. En Kwẽe Zi'j las nasales se
 * escriben con virgulilla (ã); en otros territorios, con diéresis (ä).
 */
export type GrupoSonidos = { id: string; titulo: string; nota?: string; sonidos: string[] }

export const VOCALES_BASE = ["i", "e", "a", "u"] as const
const NAS: Record<string, string> = { i: "ĩ", e: "ẽ", a: "ã", u: "ũ" }
export const VARIACIONES: { id: string; titulo: string; forma: (v: string) => string }[] = [
  { id: "breve", titulo: "Breve", forma: (v) => v },
  { id: "larga", titulo: "Larga", forma: (v) => v + v },
  { id: "interrupta", titulo: "Interrumpida", forma: (v) => v + "'" },
  { id: "aspirada", titulo: "Aspirada", forma: (v) => v + "h" },
  { id: "nasal", titulo: "Nasal", forma: (v) => NAS[v] },
  // Nasal larga: la virgulilla va solo en la primera vocal (ãa).
  { id: "nasal-larga", titulo: "Nasal larga", forma: (v) => NAS[v] + v },
  { id: "nasal-interrupta", titulo: "Nasal interrumpida", forma: (v) => NAS[v] + "'" },
  { id: "nasal-aspirada", titulo: "Nasal aspirada", forma: (v) => NAS[v] + "h" },
]
export const VOCALES: string[] = VOCALES_BASE.flatMap((v) => VARIACIONES.map((x) => x.forma(v)))

export const GRUPOS_CONSONANTES: GrupoSonidos[] = [
  { id: "oclusivas", titulo: "Oclusivas", sonidos: ["p", "t", "ç", "k"] },
  { id: "aspiradas", titulo: "Aspiradas", sonidos: ["ph", "th", "çh", "kh"] },
  { id: "prenasalizadas", titulo: "Prenasalizadas", nota: "Suenan con una nasal suave antes (mb, nd, nz, ng).", sonidos: ["b", "d", "z", "g"] },
  { id: "fricativas", titulo: "Fricativas", sonidos: ["s", "j"] },
  { id: "nasales", titulo: "Nasales", sonidos: ["m", "n"] },
  { id: "lateral", titulo: "Lateral", sonidos: ["l"] },
  { id: "aproximantes", titulo: "Aproximantes", sonidos: ["w", "y"] },
  { id: "palatales", titulo: "Palatales", nota: "La x después de la consonante indica que se pronuncia palatalizada.", sonidos: ["px", "tx", "çx", "kx"] },
  { id: "palatales-aspiradas", titulo: "Palatales aspiradas", sonidos: ["pxh", "txh", "çxh", "kxh"] },
  { id: "prenasalizadas-palatales", titulo: "Prenasalizadas palatales", sonidos: ["bx", "dx", "zx", "gx"] },
  { id: "fricativas-palatales", titulo: "Fricativas palatales", sonidos: ["fx", "sx", "jx", "vx"] },
  { id: "nasal-palatal", titulo: "Nasal palatal", sonidos: ["nx"] },
  { id: "lateral-palatal", titulo: "Lateral palatal", sonidos: ["lx"] },
]
export const CONSONANTES: string[] = GRUPOS_CONSONANTES.flatMap((g) => g.sonidos)
export const TODOS_LOS_SONIDOS: string[] = [...VOCALES, ...CONSONANTES]

// Más largas primero, para que «pxh» no se lea como «p» + «x» + «h».
const CONS_ORDEN = [...CONSONANTES].sort((a, b) => b.length - a.length)
const DIERESIS: Record<string, string> = { ä: "ã", ë: "ẽ", ï: "ĩ", ü: "ũ" }
const ES_VOCAL = /[ieau]/
const ES_NASAL = /[ĩẽãũ]/
const BASE_DE: Record<string, string> = { ĩ: "i", ẽ: "e", ã: "a", ũ: "u" }

/** Normaliza para analizar: minúsculas, apóstrofo recto, diéresis → virgulilla. */
export function normalizarForma(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFC")
    .replace(/[’´`‘]/g, "'")
    .replace(/[äëïü]/g, (c) => DIERESIS[c])
}

/** Parte una palabra en los sonidos del alfabeto (lo que no reconoce lo salta). */
export function sonidosDe(palabra: string): string[] {
  const s = normalizarForma(palabra)
  const out: string[] = []
  let i = 0
  while (i < s.length) {
    const c = s[i]
    if (ES_VOCAL.test(c) || ES_NASAL.test(c)) {
      const nasal = ES_NASAL.test(c)
      const base = nasal ? BASE_DE[c] : c
      const sig = s[i + 1]
      if (sig === base) { out.push(c + sig); i += 2; continue } // larga / nasal larga
      if (sig === "'") { out.push(c + "'"); i += 2; continue } // interrumpida
      // Aspirada: h tras vocal que no forma parte de otra consonante (kh, ph…).
      if (sig === "h") { out.push(c + "h"); i += 2; continue }
      out.push(c); i += 1; continue
    }
    const cons = CONS_ORDEN.find((g) => s.startsWith(g, i))
    if (cons) { out.push(cons); i += cons.length; continue }
    i += 1
  }
  return out
}

export type CandidataEjemplo = { id: string; nasaYuwe: string; spanish: string; audioUrl: string | null }

/** Sugerencia automática: la palabra más corta con audio que tiene ese sonido. */
export function sugerirEjemplo(sonido: string, palabras: CandidataEjemplo[]): CandidataEjemplo | null {
  const conAudio = palabras.filter((p) => p.audioUrl).sort((a, b) => a.nasaYuwe.length - b.nasaYuwe.length)
  return conAudio.find((p) => sonidosDe(p.nasaYuwe).includes(sonido)) ?? null
}

/** Grupo al que pertenece un sonido (para el panel y la página pública). */
export function grupoDe(sonido: string): string {
  if (VOCALES.includes(sonido)) return "vocales"
  return GRUPOS_CONSONANTES.find((g) => g.sonidos.includes(sonido))?.id ?? "otro"
}
