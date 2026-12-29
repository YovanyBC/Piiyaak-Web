/**
 * Parte las palabras de un ejemplo en piezas: raíz (una ficha) y sufijos
 * (morfemas). Sirve para la versión hablada («Yata' wula'») y para la
 * separada («Yat a' wula a'»). Lo que no reconoce queda sin enlazar, para
 * que lo revise una persona: nunca inventa.
 *
 * Funciones puras: reciben las raíces y los morfemas que hay en la base.
 */

export type Raiz = { forma: string; fichaId: string; territorioId: string | null }
export type MorfemaSeg = { id: string; forma: string; formaCorta: string | null; grupo: string; significado: string; territorioId: string | null }
export type Segmento = { texto: string; tipo: "raiz" | "morfema" | "desconocido"; fichaId?: string | null; morfemaId?: string | null }

const APOS = /[’´`ʼ‘]/g
export const norm = (s: string) => s.normalize("NFC").replace(APOS, "'").toLocaleLowerCase("es").trim()
const VOCAL = /[aeiouãẽĩõũäëïöüáéíóú]$/i

/** Preferencias cuando varios morfemas se escriben igual: al final, la persona/estado; si no, lo demás. */
const PESO_GRUPO: Record<string, number> = { persona: 0, negacion: 1, voluntad: 2, tiempo: 3, fase: 4, modo: 5, "derivacion-verbo": 6, "derivacion-nombre": 7, caso: 8 }

function elegirMorfema(cands: MorfemaSeg[], alFinal: boolean, territorioId: string | null): MorfemaSeg {
  return [...cands].sort((a, b) => {
    const t = (m: MorfemaSeg) => (m.territorioId && m.territorioId === territorioId ? 0 : m.territorioId ? 2 : 1)
    if (t(a) !== t(b)) return t(a) - t(b)
    const pa = PESO_GRUPO[a.grupo] ?? 9
    const pb = PESO_GRUPO[b.grupo] ?? 9
    // Al final de la palabra se prefiere persona/estado; antes, lo que no es persona.
    if (alFinal) return pa - pb
    return (pa === 0 ? 10 : pa) - (pb === 0 ? 10 : pb)
  })[0]!
}

export type Diccionario = { raices: Raiz[]; morfemas: MorfemaSeg[] }

/** Formas de morfema (completa y corta) → candidatos. */
function indiceMorfemas(morfemas: MorfemaSeg[]) {
  const m = new Map<string, MorfemaSeg[]>()
  for (const x of morfemas) {
    for (const f of [x.forma, x.formaCorta]) {
      if (!f || /[ …]/.test(f)) continue // «je … 'n», «uuk / iik» no se buscan así
      const k = norm(f)
      if (!k) continue
      m.set(k, [...(m.get(k) ?? []), x])
    }
  }
  return m
}

/** Cadena de sufijos que consume todo el resto, o null. */
function cadena(resto: string, idx: Map<string, MorfemaSeg[]>, territorioId: string | null, original: string, desde: number): Segmento[] | null {
  if (!resto) return []
  const formas = [...idx.keys()].filter((k) => resto.startsWith(k)).sort((a, b) => b.length - a.length)
  for (const f of formas) {
    const despues = resto.slice(f.length)
    const sigue = cadena(despues, idx, territorioId, original, desde + f.length)
    if (sigue) {
      const m = elegirMorfema(idx.get(f)!, despues === "", territorioId)
      return [{ texto: original.slice(desde, desde + f.length), tipo: "morfema", morfemaId: m.id }, ...sigue]
    }
  }
  return null
}

/** Piezas de una palabra. */
export function segmentarPalabra(palabra: string, dic: Diccionario, territorioId: string | null, _idx?: Map<string, MorfemaSeg[]>): Segmento[] {
  const original = palabra.normalize("NFC").replace(APOS, "'")
  const p = norm(palabra)
  if (!p) return []
  const idx = _idx ?? indiceMorfemas(dic.morfemas)
  const raizDe = (forma: string) => {
    const r = dic.raices.filter((x) => norm(x.forma) === forma)
    const ids = [...new Set(r.map((x) => x.fichaId))]
    const delTerr = r.filter((x) => x.territorioId === territorioId)
    const ids2 = [...new Set(delTerr.map((x) => x.fichaId))]
    if (ids2.length === 1) return ids2[0]!
    return ids.length === 1 ? ids[0]! : null // homónimos: que decida una persona
  }
  const entera = raizDe(p)
  // 1) La palabra entera es un morfema (versión separada: «a'»); si además tiene ficha, se enlaza también.
  if (idx.has(p)) return [{ texto: original, tipo: "morfema", morfemaId: elegirMorfema(idx.get(p)!, true, territorioId).id, fichaId: entera }]
  // 2) La palabra entera es una raíz.
  if (entera) return [{ texto: original, tipo: "raiz", fichaId: entera }]
  // 3) Raíz (o un morfema como «mee») + sufijos, probando de la más larga a la más corta.
  const inicios = [
    ...new Set(dic.raices.map((r) => norm(r.forma)).filter((f) => f.length >= 2 && p.startsWith(f) && f.length < p.length)),
  ].sort((a, b) => b.length - a.length)
  for (const f of inicios) {
    const id = raizDe(f)
    const resto = cadena(p.slice(f.length), idx, territorioId, original, f.length)
    if (resto) return [{ texto: original.slice(0, f.length), tipo: "raiz", fichaId: id }, ...resto]
  }
  const morfInicio = [...idx.keys()].filter((k) => k.length >= 2 && p.startsWith(k) && k.length < p.length).sort((a, b) => b.length - a.length)
  for (const f of morfInicio) {
    const resto = cadena(p.slice(f.length), idx, territorioId, original, f.length)
    if (resto) return [{ texto: original.slice(0, f.length), tipo: "morfema", morfemaId: elegirMorfema(idx.get(f)!, false, territorioId).id }, ...resto]
  }
  return [{ texto: original, tipo: "desconocido" }]
}

const PUNT = /^[.,;:!?¡¿"“”«»()[\]…-]+|[.,;:!?¡¿"“”«»()[\]…-]+$/g
export const palabras = (frase: string) =>
  frase
    .normalize("NFC")
    .replace(APOS, "'")
    .split(/\s+/)
    .map((t) => t.replace(PUNT, ""))
    .filter(Boolean)

/** ¿Es la versión separada? Lo es si trae un morfema suelto (como «a'»). */
export function esSeparada(frase: string, dic: Diccionario): boolean {
  const idx = indiceMorfemas(dic.morfemas)
  return palabras(frase).some((t) => idx.has(norm(t)))
}

export type PalabraAnalizada = { texto: string; segmentos: Segmento[] }

export function analizarFrase(frase: string, dic: Diccionario, territorioId: string | null): PalabraAnalizada[] {
  const idx = indiceMorfemas(dic.morfemas)
  return palabras(frase).map((t) => ({ texto: t, segmentos: segmentarPalabra(t, dic, territorioId, idx) }))
}

/** De la versión hablada a la separada: cada pieza aparte, con la forma completa del morfema. */
export function separadaDesde(analisis: PalabraAnalizada[], dic: Diccionario): string {
  const porId = new Map(dic.morfemas.map((m) => [m.id, m]))
  return analisis
    .flatMap((p) => p.segmentos.map((s) => (s.tipo === "morfema" && s.morfemaId ? porId.get(s.morfemaId)?.forma ?? s.texto : s.texto)))
    .join(" ")
}

/** De la separada a la hablada: cada morfema suelto se une a la palabra anterior (forma corta tras vocal). */
export function habladaDesde(analisis: PalabraAnalizada[], dic: Diccionario): string {
  const porId = new Map(dic.morfemas.map((m) => [m.id, m]))
  const out: string[] = []
  for (const p of analisis) {
    const s = p.segmentos
    if (out.length && s.length === 1 && s[0]!.tipo === "morfema" && s[0]!.morfemaId) {
      const m = porId.get(s[0]!.morfemaId)
      const prev = out[out.length - 1]!
      const corta = m?.formaCorta && VOCAL.test(prev) ? m.formaCorta : null
      out[out.length - 1] = prev + (corta ?? p.texto)
    } else out.push(p.texto)
  }
  return out.join(" ")
}

/**
 * Muestra una palabra en otro territorio: cambia solo la raíz por la forma
 * de esa ficha en el territorio (si la hay); los sufijos quedan igual.
 */
export function adaptarPalabra(segmentos: Segmento[], formaEn: (fichaId: string) => string | null): { texto: string; adaptada: boolean } {
  let adaptada = false
  const texto = segmentos
    .map((s, i) => {
      if (s.tipo !== "raiz" || !s.fichaId) return s.texto
      const f = formaEn(s.fichaId)
      if (!f || norm(f) === norm(s.texto)) return s.texto
      adaptada = true
      const base = f.normalize("NFC")
      // Conserva la mayúscula inicial de la palabra original.
      return i === 0 && /^\p{Lu}/u.test(s.texto) ? base.charAt(0).toLocaleUpperCase("es") + base.slice(1) : i === 0 ? base.toLocaleLowerCase("es") : base
    })
    .join("")
  return { texto, adaptada }
}
