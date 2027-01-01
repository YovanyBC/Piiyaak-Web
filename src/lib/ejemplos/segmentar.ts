import { IRREGULARES } from "@/lib/gramatica/verbos-kwe"

/**
 * Parte las palabras de un ejemplo en piezas: raíz (una ficha) y sufijos
 * (morfemas). Sirve para la versión hablada («Yata' wula'») y para la
 * separada («Yat a' wula a'»). Lo que no reconoce queda sin enlazar, para
 * que lo revise una persona: nunca inventa.
 *
 * Funciones puras: reciben las raíces y los morfemas que hay en la base.
 */

/** clase: la de la ficha (V, VN, N, Q), para decidir entre homónimos (Isa = contar / verdad). */
export type Raiz = { forma: string; fichaId: string; territorioId: string | null; clase?: string | null }

const GRUPOS_VERBO = new Set(["persona", "fase", "tiempo", "voluntad", "negacion", "modo", "derivacion-verbo"])
const GRUPOS_NOMBRE = new Set(["caso", "derivacion-nombre"])
export type MorfemaSeg = {
  id: string
  forma: string
  formaCorta: string | null
  grupo: string
  significado: string
  territorioId: string | null
  tipo?: string | null
  /** Ficha del diccionario que corresponde a esta pieza (a', k…). */
  fichaId?: string | null
}
/** union = vocal que se agrega entre la raíz y la pieza (Piiy + a + ç + th). */
export type Segmento = { texto: string; tipo: "raiz" | "morfema" | "union" | "desconocido"; fichaId?: string | null; morfemaId?: string | null }

const APOS = /[’´`ʼ‘]/g
export const norm = (s: string) => s.normalize("NFC").replace(APOS, "'").toLocaleLowerCase("es").trim()
const VOCAL = /[aeiouãẽĩõũäëïöüáéíóú]$/i

/** Preferencias cuando varios morfemas se escriben igual: al final, la persona/estado; si no, lo demás. */
const PESO_GRUPO: Record<string, number> = { persona: 0, negacion: 1, voluntad: 2, tiempo: 3, fase: 4, modo: 5, "derivacion-verbo": 6, "derivacion-nombre": 7, caso: 8 }

/**
 * Elige entre morfemas que se escriben igual.
 * - Al final de la última palabra: persona (k = él/ella, a' = está).
 * - Al final de otra palabra: caso (a' = tema de la oración).
 * - En medio de la palabra: lo que no es persona.
 * El territorio solo desempata.
 */
function elegirMorfema(cands: MorfemaSeg[], alFinal: boolean, territorioId: string | null, ultimaPalabra = true): MorfemaSeg {
  const peso = (m: MorfemaSeg) => {
    const p = PESO_GRUPO[m.grupo] ?? 9
    if (alFinal && !ultimaPalabra) return m.grupo === "caso" ? -1 : p
    if (alFinal) return p
    return p === 0 ? 10 : p
  }
  const t = (m: MorfemaSeg) => (m.territorioId && m.territorioId === territorioId ? 0 : m.territorioId ? 2 : 1)
  return [...cands].sort((a, b) => peso(a) - peso(b) || t(a) - t(b))[0]!
}

const NASAL: Record<string, string> = { a: "ã", e: "ẽ", i: "ĩ", o: "õ", u: "ũ" }
const nasalizar = (f: string) => f.replace(/[aeiou]/g, (v) => NASAL[v]!)

/**
 * formas: palabras que arma el conjugador (sin tilde de más: en minúscula) con
 * sus piezas ya enlazadas. Se usa cuando la palabra no se pudo partir sola.
 */
export type Diccionario = { raices: Raiz[]; morfemas: MorfemaSeg[]; formas?: Map<string, Segmento[]> }

/** Formas de morfema (completa y corta) → candidatos. */
function indiceMorfemas(morfemas: MorfemaSeg[]) {
  const m = new Map<string, MorfemaSeg[]>()
  for (const x of morfemas) {
    // «ku / k» = dos formas cortas; «je … 'n» (dos partes) no se busca así.
    const formas = [x.forma, x.formaCorta].flatMap((f) => (f ? f.split(" / ") : []))
    for (const f of formas) {
      if (!f || /[ …]/.test(f)) continue
      const k = norm(f)
      if (!k) continue
      // También la forma nasalizada: tras una raíz nasal, tha'w se dice thã'w.
      for (const kk of new Set([k, nasalizar(k)])) m.set(kk, [...(m.get(kk) ?? []), x])
    }
  }
  return m
}

/** Cadena de sufijos que consume todo el resto, o null. */
const GRUPOS_CON_UNION = new Set(["fase", "tiempo"])

type Contexto = { ultimaPalabra: boolean; trasConsonante: boolean; prevGrupo?: string | null; raizVerbo?: boolean }

/** Quita candidatos que no caben aquí (si queda alguno). */
function filtrar(cands: MorfemaSeg[], ctx: Contexto): MorfemaSeg[] {
  let c = cands
  // Tras una persona no viene otra persona (dehe'th-tx = pues, no «ellos»).
  if (ctx.prevGrupo === "persona" && c.some((m) => m.grupo !== "persona")) c = c.filter((m) => m.grupo !== "persona")
  // Tras la raíz de un verbo no van los casos de los nombres (dehn ũsth: -n de posición, no «hacia»).
  if (ctx.raizVerbo && c.some((m) => m.grupo !== "caso")) c = c.filter((m) => m.grupo !== "caso")
  return c
}

const grupoDe = (id: string | null | undefined, idx: Map<string, MorfemaSeg[]>) =>
  id ? [...idx.values()].flat().find((m) => m.id === id)?.grupo : undefined

/** union + fase/tiempo + … + persona (piiy-a-'-th); no vale si la unión va directo a la persona (u'p-a' es a'). */
const unionValida = (segs: Segmento[], idx: Map<string, MorfemaSeg[]>) =>
  GRUPOS_CON_UNION.has(grupoDe(segs[1]?.morfemaId, idx) ?? "") && segs.slice(2).some((x) => grupoDe(x.morfemaId, idx) === "persona")

function cadena(
  resto: string,
  idx: Map<string, MorfemaSeg[]>,
  territorioId: string | null,
  original: string,
  desde: number,
  ctx: Contexto
): Segmento[] | null {
  if (!resto) return []
  // Vocal de unión primero cuando la siguen una pieza de fase o tiempo y una persona:
  // piiy-a-'-th (lo hace), no piiy + a' (tema) + th.
  const union = () => {
    if (!ctx.trasConsonante || !/^[aeiu]/.test(resto)) return null
    const siguiente = resto.slice(1)
    const pieza = [...idx.keys()].some((k) => siguiente.startsWith(k) && idx.get(k)!.some((m) => GRUPOS_CON_UNION.has(m.grupo)))
    if (!pieza) return null
    const sigue = cadena(siguiente, idx, territorioId, original, desde + 1, { ...ctx, trasConsonante: false })
    if (sigue && sigue[0]?.tipo === "morfema") return [{ texto: original.slice(desde, desde + 1), tipo: "union" as const }, ...sigue]
    return null
  }
  const primero = union()
  if (primero && unionValida(primero, idx)) return primero
  const formas = [...idx.keys()].filter((k) => resto.startsWith(k)).sort((a, b) => b.length - a.length)
  for (const f of formas) {
    const despues = resto.slice(f.length)
    const m = elegirMorfema(filtrar(idx.get(f)!, ctx), despues === "", territorioId, ctx.ultimaPalabra)
    const sigue = cadena(despues, idx, territorioId, original, desde + f.length, {
      ...ctx,
      trasConsonante: !VOCAL.test(f),
      prevGrupo: m.grupo,
      raizVerbo: false,
    })
    if (sigue) return [{ texto: original.slice(desde, desde + f.length), tipo: "morfema", morfemaId: m.id }, ...sigue]
  }
  return primero
}

/**
 * Formas que toma una raíz al recibir piezas: la h final se vuelve vocal larga
 * (Deh → Dee-wẽ, Yahy → Yaay-).
 */
function variantesPorTipo(forma: string): Map<string, string> {
  const f = norm(forma)
  const out = new Map([["base", f]])
  // Raíces que cambian con la vocal propia (sxihka → sxika'th, u'j → u'jwe'th, ũ' → ũ'wẽ'ku'th).
  if (IRREGULARES[f]) out.set("irregular", IRREGULARES[f]!)
  // La h tras vocal puede caer: sxihka → sxika.
  const sinH = f.replace(/([aeiouãẽĩõũ])h(?=[^aeiouãẽĩõũ'y w])/g, "$1")
  if (sinH !== f) out.set("sinH", sinH)
  const m1 = f.match(/^(.*?)([aeiouãẽĩõũ])h$/)
  if (m1) out.set("larga", m1[1]! + m1[2]! + m1[2]!)
  const m2 = f.match(/^(.*?)([aeiouãẽĩõũ])h([yw])$/)
  if (m2) out.set("larga", m2[1]! + m2[2]! + m2[2]! + m2[3]!)
  return out
}
const variantes = (forma: string) => [...new Set(variantesPorTipo(forma).values())]

/** Pone la mayúscula inicial como en `modelo`. */
const comoEn = (modelo: string, t: string) =>
  /^\p{Lu}/u.test(modelo) ? t.charAt(0).toLocaleUpperCase("es") + t.slice(1) : t.charAt(0).toLocaleLowerCase("es") + t.slice(1)

/**
 * La raíz de un ejemplo, escrita con otra forma de la misma ficha: «Theg» → «Thẽg»;
 * «Dee» (de Deh) → la misma variante de la forma nueva. Null si `texto` no es
 * ninguna de las formas de origen.
 */
export function raizEquivalente(texto: string, origen: string[], destino: string): string | null {
  const t = norm(texto)
  for (const o of origen)
    for (const [tipo, v] of variantesPorTipo(o))
      if (v === t) {
        const d = variantesPorTipo(destino)
        return comoEn(texto, d.get(tipo) ?? d.get("base")!)
      }
  return null
}

/** Piezas de una palabra. */
export function segmentarPalabra(
  palabra: string,
  dic: Diccionario,
  territorioId: string | null,
  _idx?: Map<string, MorfemaSeg[]>,
  ultimaPalabra = true
): Segmento[] {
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
  const comoRaiz = dic.raices.filter((x) => norm(x.forma) === p)
  // 1) La palabra entera es un morfema suelto (versión separada: «a'»). Si también es una
  //    palabra del diccionario (Uh = águila / sembrar), solo cuenta como morfema cuando esa
  //    ficha es la de la pieza.
  if (idx.has(p)) {
    const m = elegirMorfema(idx.get(p)!, true, territorioId, ultimaPalabra)
    const esLaPieza = !comoRaiz.length || comoRaiz.some((x) => idx.get(p)!.some((c) => c.fichaId && c.fichaId === x.fichaId))
    if (esLaPieza) return [{ texto: original, tipo: "morfema", morfemaId: m.id, fichaId: entera }]
  }
  if (comoRaiz.length && !entera) return [{ texto: original, tipo: "raiz", fichaId: null }]
  // 2) La palabra entera es una raíz.
  if (entera) return [{ texto: original, tipo: "raiz", fichaId: entera }]
  // 3) Raíz (o un morfema como «mee») + sufijos, probando de la más larga a la más corta.
  // Raíces que pueden iniciar la palabra, con sus variantes (Dee- de Deh). Una variante
  // que coincide con otra palabra del diccionario (Dee = dónde) queda sin enlazar.
  const porInicio = new Map<string, Set<string>>()
  for (const r of dic.raices) {
    if (territorioId && r.territorioId && r.territorioId !== territorioId) continue
    for (const v of variantes(r.forma)) {
      if (v.length < 2 || !p.startsWith(v) || v.length >= p.length) continue
      porInicio.set(v, new Set([...(porInicio.get(v) ?? []), r.fichaId]))
    }
  }
  if (!porInicio.size)
    for (const r of dic.raices)
      for (const v of variantes(r.forma))
        if (v.length >= 2 && p.startsWith(v) && v.length < p.length) porInicio.set(v, new Set([...(porInicio.get(v) ?? []), r.fichaId]))
  const clase = new Map(dic.raices.map((r) => [r.fichaId, r.clase ?? null]))
  const inicios = [...porInicio.keys()].sort((a, b) => b.length - a.length)
  for (const f of inicios) {
    const verbo = [...porInicio.get(f)!].some((x) => clase.get(x) === "V" || clase.get(x) === "VN")
    const resto = cadena(p.slice(f.length), idx, territorioId, original, f.length, { ultimaPalabra, trasConsonante: !VOCAL.test(f), raizVerbo: verbo })
    if (!resto) continue
    const fichas = [...porInicio.get(f)!]
    let id = fichas.length === 1 ? fichas[0]! : null
    if (!id) {
      // Homónimos: la primera pieza dice si la raíz funciona como verbo o como nombre.
      const primera = resto.find((x) => x.tipo === "morfema" && x.morfemaId)
      const grupo = primera ? dic.morfemas.find((m) => m.id === primera.morfemaId)?.grupo : null
      const quiere = grupo && GRUPOS_VERBO.has(grupo) ? "verbo" : grupo && GRUPOS_NOMBRE.has(grupo) ? "nombre" : null
      const esVerbo = (c: string | null | undefined) => c === "V" || c === "VN"
      const elegidas = quiere ? fichas.filter((x) => (quiere === "verbo" ? esVerbo(clase.get(x)) : clase.get(x) && !esVerbo(clase.get(x)))) : []
      if (elegidas.length === 1) id = elegidas[0]!
    }
    return [{ texto: original.slice(0, f.length), tipo: "raiz", fichaId: id }, ...resto]
  }
  // Al comienzo solo valen prefijos o piezas de 3 letras o más (mee-): «Pagu» no es Pa + gu.
  const morfInicio = [...idx.keys()]
    .filter((k) => p.startsWith(k) && k.length < p.length && (k.length >= 3 || idx.get(k)!.some((m) => m.tipo === "prefijo")))
    .sort((a, b) => b.length - a.length)
  for (const f of morfInicio) {
    const resto = cadena(p.slice(f.length), idx, territorioId, original, f.length, { ultimaPalabra, trasConsonante: !VOCAL.test(f) })
    if (resto) return [{ texto: original.slice(0, f.length), tipo: "morfema", morfemaId: elegirMorfema(idx.get(f)!, false, territorioId).id }, ...resto]
  }
  const conjugada = dic.formas?.get(p)
  if (conjugada && (!territorioId || territorioId === "wila")) {
    let i = 0
    return conjugada.map((s) => ({ ...s, texto: original.slice(i, (i += s.texto.length)) }))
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
  const ps = palabras(frase)
  return ps.map((t, i) => ({ texto: t, segmentos: segmentarPalabra(t, dic, territorioId, idx, i === ps.length - 1) }))
}

/**
 * De la versión hablada a la separada: cada pieza aparte, con la forma completa
 * del morfema. La vocal de unión y el saltillo solo van con lo anterior
 * (Piiya ç thu, Wẽzi' thu, Uwe' thu).
 */
export function separadaDesde(analisis: PalabraAnalizada[], dic: Diccionario): string {
  const porId = new Map(dic.morfemas.map((m) => [m.id, m]))
  const out: string[] = []
  for (const p of analisis) {
    p.segmentos.forEach((s, i) => {
      const t = s.tipo === "morfema" && s.morfemaId ? (porId.get(s.morfemaId)?.forma ?? s.texto) : s.texto
      const pegada = i > 0 && (s.tipo === "union" || /^'+$/.test(t))
      if (pegada && out.length) out[out.length - 1] += t
      else out.push(t)
    })
  }
  return out.join(" ")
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

export type Adaptador = {
  /** Forma de la ficha en el territorio pedido (o null). */
  formaEn: (fichaId: string) => string | null
  /** Formas de la ficha en el territorio del ejemplo. */
  origen?: (fichaId: string) => string[]
  /**
   * El sufijo equivalente en el territorio pedido, pegado a `previo` (yo: -th →
   * -thu en Tierradentro). `null` = no se conoce el equivalente: no se arma.
   * `undefined` = queda como está. «» = allá no se marca.
   */
  morfemaEn?: (morfemaId: string, ctx: { previo: string; antes: string | null }) => string | null | undefined
  /** Raíz con la vocal de «lo hace» allá (Aph → aphaa en Tierradentro), si se conoce. */
  temaEn?: (raiz: string, siguienteMorfemaId: string) => string | null
  /** El territorio registra raíces solas (Tierradentro: Piya es la raíz, no Pi + ya). */
  raicesSolas?: boolean
}

/** Formas que ya traen una terminación de verbo pegada (Toribío: Thegya, Kũhnxa'). */
const TERMINACION_PEGADA = /(ya|xa)'?$/

/**
 * Muestra una palabra en otro territorio: la raíz con la forma de esa ficha y
 * los sufijos con los de allá, si se conocen. `imposible` = no se puede armar
 * sin inventar (la forma del territorio ya trae una terminación).
 */
export function adaptarPalabra(segmentos: Segmento[], a: Adaptador): { texto: string; adaptada: boolean; imposible?: boolean } {
  const original = segmentos.map((s) => s.texto).join("")
  const raiz = segmentos.find((s) => s.tipo === "raiz" && s.fichaId)
  const forma = raiz ? a.formaEn(raiz.fichaId!) : null
  // Sin forma en ese territorio no se toca nada, ni los sufijos.
  if (!raiz || !forma) return { texto: original, adaptada: false }
  const conSufijos = segmentos.some((s) => s.tipo === "morfema")
  if (conSufijos && !a.raicesSolas && TERMINACION_PEGADA.test(norm(forma)) && !TERMINACION_PEGADA.test(norm(raiz.texto)))
    return { texto: original, adaptada: false, imposible: true }
  let texto = ""
  let antes: string | null = null
  let saltarUnion = false
  for (const [i, s] of segmentos.entries()) {
    if (s === raiz) {
      const eq = norm(forma) === norm(s.texto) ? s.texto : raizEquivalente(s.texto, a.origen?.(s.fichaId!) ?? [], forma)
      const base = eq ?? (i === 0 ? comoEn(s.texto, forma.normalize("NFC")) : forma.normalize("NFC"))
      const sig = segmentos[i + 1]?.tipo === "union" ? segmentos[i + 2] : segmentos[i + 1]
      const tema = sig?.tipo === "morfema" && sig.morfemaId ? a.temaEn?.(forma, sig.morfemaId) : null
      if (tema) saltarUnion = true
      texto += tema ? comoEn(s.texto, tema) : base
    } else if (s.tipo === "union" && saltarUnion) continue
    else if (s.tipo === "morfema" && s.morfemaId) {
      const m = a.morfemaEn?.(s.morfemaId, { previo: texto, antes })
      if (m === null) return { texto: original, adaptada: false, imposible: true }
      texto += m ?? s.texto
      antes = s.morfemaId
    } else texto += s.texto
  }
  return { texto, adaptada: norm(texto) !== norm(original) }
}
