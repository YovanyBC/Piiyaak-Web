/**
 * Conjugador de verbos. Reglas de Kwẽe Zi'j probadas por el equipo (hoja
 * «Prueba de reglas», 2-1-2027) y correcciones del mismo día. Las terminaciones
 * vienen del perfil del territorio (perfiles.ts); aquí está cómo cambia la raíz.
 */
import { normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import { PERFIL_KWEE_ZIJ, type PerfilVerbal } from "./perfiles"

export type PersonaVerbo = "1s" | "2s" | "3s" | "1p" | "2p" | "3p"
export const PERSONAS_VERBO: [PersonaVerbo, string][] = [
  ["1s", "yo"],
  ["2s", "tú"],
  ["3s", "él / ella"],
  ["1p", "nosotros"],
  ["2p", "ustedes"],
  ["3p", "ellos / ellas"],
]

export const TIEMPOS_VERBO = {
  cumplida: "Acaba de…",
  presente: "Lo hace ahora",
  proceso: "Se está …-ando",
  noVisto: "Estaba …-ando (no lo vi)",
  costumbre: "Costumbre / estaba",
  lejano: "Ayer o antes",
  reciente: "Desde anoche",
  negacion: "No (acaba de)",
  noReciente: "No, desde anoche",
  noLejano: "No, ayer o antes",
  querer: "Quiere…",
  noQuerer: "No quiere…",
  va: "Va a… (yo)",
  futuro: "Futuro",
  invitacion: "Invitación (vamos a…)",
  orden: "Orden",
  prohibicion: "No lo hagas",
  a: "A… (a hacerlo)",
  gerundio: "…-ando (haciéndolo)",
  deber: "Debe…",
  agente: "El que lo hace",
  preguntaCumplida: "¿Lo hizo?",
  preguntaPresente: "¿Lo hace ahora?",
  preguntaQuerer: "¿Quiere…?",
} as const
export type TiempoVerbo = keyof typeof TIEMPOS_VERBO

/** Los tiempos, agrupados por lo que la persona quiere decir. */
export const GRUPOS_TIEMPO: { id: string; nombre: string; tiempos: TiempoVerbo[] }[] = [
  { id: "afirmar", nombre: "Decir", tiempos: ["cumplida", "presente", "proceso", "noVisto", "costumbre", "lejano", "reciente", "va", "futuro"] },
  { id: "negar", nombre: "Decir que no", tiempos: ["negacion", "noReciente", "noLejano", "noQuerer", "prohibicion"] },
  { id: "preguntar", nombre: "Preguntar", tiempos: ["preguntaPresente", "preguntaCumplida", "preguntaQuerer"] },
  { id: "pedir", nombre: "Querer y pedir", tiempos: ["querer", "invitacion", "orden"] },
  { id: "otras", nombre: "Otras formas", tiempos: ["gerundio", "a", "deber", "agente"] },
]

/** Lo que se guarda de un verbo en la escritura de cada territorio. */
export type DatosVerbo = {
  clase: "ACCION" | "DESCRIPTIVO"
  /** Vocal propia: la que va entre la raíz y la terminación (u, a, wẽ, we…). */
  vocal?: string | null
  /** Raíz con su vocal, si no sale de la regla (Yuh → yuwe). */
  tema?: string | null
  /** Raíz, si en ese territorio la ficha muestra otra forma (Piiyya «a aprender» → piiy). */
  raiz?: string | null
  /** La otra raíz, cuando se usan las dos (Fxi' y Fxi'j): sus formas salen al lado, como otra manera de decirlo. */
  otraRaiz?: string | null
  /** Vocal propia de la otra raíz, si no es la misma (Ũsu's con u, Ũs con e). */
  otraVocal?: string | null
  /** Tiempos en que un descriptivo va con la raíz sola (U'p quiere: U'pwẽeth). */
  sinVocal?: TiempoVerbo[]
  /** Formas dichas por el equipo que no siguen la regla: {"presente.3s": "Jiia'"}; "" = no se dice o falta. */
  excepciones?: Record<string, string>
}
/** Cada trozo de una palabra, con la clave que dice qué es (ver piezas-verbo.ts). */
export type ClavePieza = "raiz" | "vocal" | "persona" | "saltillo" | "seEsta" | "pasado" | "reciente" | "negacion" | "quiere" | "futuro" | "invitacion" | "prohibitivo" | "agente" | "orden" | "ordenPlural" | "aVerbo" | "gerundio" | "pregunta" | "con" | "lugar" | "desde"
export type Pieza = { texto: string; clave: ClavePieza; persona?: PersonaVerbo }
/** formas: la primera es la principal; piezas: las de la principal (vacío si es una excepción). */
export type FormaVerbo = { tiempo: TiempoVerbo; persona: PersonaVerbo | null; formas: string[]; piezas: Pieza[]; excepcion?: boolean }
export type ResultadoVerbo = { raizAnteVocal: string; tema: string | null; temaLargo: string | null; formas: FormaVerbo[]; avisos: string[] }

const V = "aeiouãẽĩõũ"
const BASE: Record<string, string> = { ã: "a", ẽ: "e", ĩ: "i", õ: "o", ũ: "u" }
const plana = (c: string) => BASE[c] ?? c
const mismaVocal = (a: string, b: string) => plana(a) === plana(b)
/** ¿Tres vocales iguales seguidas? No se escribe así: la unión queda por confirmar. */
const TRES = new RegExp(`([${V}])([${V}])([${V}])`)
const tresIguales = (s: string) => {
  for (let i = 0; i + 2 < s.length; i++) {
    const m = TRES.exec(s.slice(i, i + 3))
    if (m && mismaVocal(m[1]!, m[2]!) && mismaVocal(m[2]!, m[3]!)) return true
  }
  return false
}

const limpia = (s: string) => normalizaForma(s).toLocaleLowerCase("es")

/** Raíz cuando le sigue una vocal: Yahy → yaay, Pehd → ped, Sxihka → sxika. La h final se queda (Deh). */
export function raizAnteVocal(raiz: string): string {
  const r = limpia(raiz)
  const larga = new RegExp(`^(.*)([${V}])h([wny])$`).exec(r)
  if (larga) return `${larga[1]}${larga[2]}${larga[2]}${larga[3]}`
  return r.replace(new RegExp(`([${V}])h(?=[^${V}'\\s])`, "g"), "$1")
}

/** Raíz ante wẽe, nuu y nas: la h final alarga la vocal (Deh → dee); Uh → uuh, Ah → aah; Kaah ya es larga. */
export function raizAnteConsonante(raiz: string): string {
  const r = raizAnteVocal(raiz)
  const m = new RegExp(`^(.*)([${V}])h$`).exec(r)
  if (!m) return r
  const [, antes, v] = m as unknown as [string, string, string]
  if (antes && mismaVocal(antes.slice(-1), v)) return r
  return antes === "" ? `${v}${v}h` : `${antes}${v}${v}`
}

/** Raíces que con su vocal cambian de otra manera (confirmadas el 30-12-2026 y el 2-1-2027). */
export const TEMAS: Record<string, string> = { "u'j": "u'jwe", "ũ'": "ũ'wẽ", yuh: "yuwe" }

/** Raíz + vocal propia. Sin vocal escrita, vale la final de la raíz; si termina en x o y, i. */
export function temaDe(raiz: string, vocal?: string | null, tema?: string | null): string | null {
  const fijo = tema || TEMAS[limpia(raiz)]
  if (fijo) return limpia(fijo)
  const b = raizAnteVocal(raiz)
  const fin = b.slice(-1)
  const v = limpia(vocal ?? "") || (V.includes(fin) ? fin : /[xy]$/.test(b) ? "i" : "")
  if (!v) return null
  if (/ii$/.test(b) && !mismaVocal(v, "i")) return `${b.slice(0, -1)}y${v}`
  if (v.length === 1 && V.includes(fin) && mismaVocal(fin, v)) return b
  return b + v
}

const ultimaLarga = (t: string) => t.length > 1 && V.includes(t.slice(-1)) && V.includes(t.slice(-2, -1)) && mismaVocal(t.slice(-1), t.slice(-2, -1))
/** Ante saltillo la vocal larga se acorta: Ezee → eze'. «Morir» (Uu) no: quedaría sin raíz. */
const corto = (t: string) => (ultimaLarga(t) && t.length > 2 ? t.slice(0, -1) : t)
const largo = (t: string) => (ultimaLarga(t) ? t : t + plana(t.slice(-1)))

const FUSION: [string, string][] = [
  ["tx", "dx"],
  ["px", "bx"],
  ["kx", "gx"],
  ["çx", "zx"],
  ["p", "b"],
  ["t", "d"],
  ["k", "g"],
  ["ç", "z"],
]
/** Consonantes que se escriben con dos o tres letras: no son dos seguidas. */
const CONSONANTE = /^(?:(?:tx|px|kx|çx|dx|bx|gx|zx|sx|fx|vx|lx|nx|jx|p|t|k|ç|d|b|g|z|s|f|v|l|n|j|m|r|w|y|h)h?)/

/** Orden a uno: Piiy → mpiiy, biiy; Psxa'd → mapsxa'd; Uh → meh; Bele → beele. */
export function ordenDe(raiz: string, p: Pick<PerfilVerbal, "orden" | "ordenFusion"> = PERFIL_KWEE_ZIJ): string[] {
  const r = limpia(raiz)
  const c = r[0]!
  if (V.includes(c)) return [p.orden + (c === "u" ? "e" : c === "ũ" ? "ẽ" : c) + r.slice(1)]
  if (!p.ordenFusion) return [p.orden + r]
  if (c === "b") return [r.replace(new RegExp(`^b([${V}])(?![${V}])`), "b$1$1")]
  const primera = CONSONANTE.exec(r)?.[0] ?? c
  const sigue = r.slice(primera.length)
  if (/^[^aeiouãẽĩõũw'y]/.test(sigue)) return [`${p.orden}a${r}`]
  const con = `${p.orden}${r}`
  const f = primera.endsWith("h") ? undefined : FUSION.find(([a]) => a === primera)
  return f ? [con, f[1] + sigue] : [con]
}

const mayus = (s: string) => s && s.charAt(0).toLocaleUpperCase("es") + s.slice(1)

/** Trozos de una terminación: «ku'th» = ku' (antes) + th (yo). */
function partir(t: string, clave: ClavePieza, i: number, p: PerfilVerbal): Pieza[] {
  const persona = PERSONAS_VERBO[i]![0]
  const finales = [i === 1 ? p.opcion2.tu : i === 4 ? p.opcion2.ustedes : "", p.personas[i]!, i === 2 ? p.descriptivo.el : i === 5 ? p.descriptivo.ellos : ""]
  const fin = finales.filter((f) => f && t.endsWith(f) && t.length > f.length).sort((a, b) => b.length - a.length)[0]
  if (!fin) return [{ texto: t, clave, persona }]
  return [
    { texto: t.slice(0, -fin.length), clave },
    { texto: fin, clave: "persona", persona },
  ]
}

const unir = (ps: Pieza[]) => ps.map((x) => x.texto).join("")
/** El saltillo no se repite (Ũ' + 'th). */
const sinDoble = (ps: Pieza[]): Pieza[] => {
  const out: Pieza[] = []
  for (const x of ps) {
    const antes = out.at(-1)
    const texto = antes?.texto.endsWith("'") && x.texto.startsWith("'") ? x.texto.slice(1) : x.texto
    if (texto) out.push({ ...x, texto })
  }
  return out
}

/** Todas las formas de un verbo con las terminaciones de un territorio. */
export function conjugarVerbo(raiz: string, v: DatosVerbo, p: PerfilVerbal = PERFIL_KWEE_ZIJ): ResultadoVerbo {
  const r = conjugarRaiz(raiz, v, p)
  if (!v.otraRaiz) return r
  const otra = conjugarRaiz(v.otraRaiz, { ...v, raiz: null, otraRaiz: null, tema: null, vocal: v.otraVocal || v.vocal, excepciones: undefined }, p)
  const formas = r.formas.map((f) => {
    const o = otra.formas.find((x) => x.tiempo === f.tiempo && x.persona === f.persona)
    return o && !f.excepcion ? { ...f, formas: [...new Set([...f.formas, ...o.formas])] } : f
  })
  return { ...r, formas, avisos: [...new Set([...r.avisos, ...otra.avisos])] }
}

function conjugarRaiz(raiz: string, v: DatosVerbo, p: PerfilVerbal): ResultadoVerbo {
  const r = limpia(v.raiz || raiz)
  const avisos: string[] = []
  if (!r) return { raizAnteVocal: "", tema: null, temaLargo: null, formas: [], avisos: ["Falta la raíz."] }
  const anteV = raizAnteVocal(r)
  const anteC = raizAnteConsonante(r)
  const temaBase = temaDe(r, v.vocal, v.tema)
  const tema = temaBase && corto(temaBase)
  const temaL = temaBase && largo(temaBase)
  const desc = v.clase === "DESCRIPTIVO"
  if (!tema) avisos.push("Falta la vocal propia: sin ella no salen el presente, «se está», la costumbre, el futuro ni la invitación.")
  if (/\s/.test(r)) avisos.push("Son varias palabras: revisa a mano dónde va la terminación.")

  const out: FormaVerbo[] = []
  const sospechosas: string[] = []
  const R = (t: string): Pieza[] => [{ texto: t, clave: "raiz" }]
  /** Tema = raíz + vocal propia (piiy + a). */
  const T = (t: string): Pieza[] => (t.startsWith(anteV) && t.length > anteV.length ? [...R(anteV), { texto: t.slice(anteV.length), clave: "vocal" }] : R(t))
  const pon = (tiempo: TiempoVerbo, persona: PersonaVerbo | null, ...opciones: (Pieza[] | null | "" | false)[]) => {
    const ex = (persona ? v.excepciones?.[`${tiempo}.${persona}`] : undefined) ?? v.excepciones?.[tiempo]
    if (ex !== undefined) {
      const dichas = ex.split("/").map((x) => normalizaForma(x)).filter(Boolean)
      if (dichas.length) out.push({ tiempo, persona, formas: dichas.map(mayus), piezas: [], excepcion: true })
      return
    }
    const formas: string[] = []
    let piezas: Pieza[] = []
    for (const o of opciones) {
      if (!o) continue
      const ps = sinDoble(o)
      const g = mayus(unir(ps))
      if (tresIguales(g.toLocaleLowerCase("es"))) sospechosas.push(g)
      else if (!formas.includes(g)) {
        formas.push(g)
        if (formas.length === 1) piezas = ps
      }
    }
    if (formas.length) out.push({ tiempo, persona, formas, piezas })
  }
  const seis = (tiempo: TiempoVerbo, f: (i: number) => (Pieza[] | null | "" | false)[]) => PERSONAS_VERBO.forEach(([k], i) => pon(tiempo, k, ...f(i)))
  const per = (i: number, t = p.personas[i]!): Pieza => ({ texto: t, clave: "persona", persona: PERSONAS_VERBO[i]![0] })
  /** -i'g, -i'w: otra manera de decir tú y ustedes. Si la base acaba en i, no se agrega otra (Jii'w). */
  const dos = (base: string, i: number): Pieza[] | null => {
    const t = i === 1 ? p.opcion2.tu : i === 4 ? p.opcion2.ustedes : ""
    return t ? [{ texto: base, clave: "raiz" }, per(i, base.endsWith("i") && t.startsWith("i") ? t.slice(1) : t)] : null
  }
  const salto: Pieza = { texto: p.saltillo, clave: "saltillo" }
  /** Los descriptivos llevan su vocal en estos tiempos, menos los que se digan. */
  const conVocal = (t: TiempoVerbo) => desc && !v.sinVocal?.includes(t)

  if (conVocal("cumplida")) seis("cumplida", (i) => [temaL && [...T(temaL), per(i)], tema && [...T(tema), per(i)], temaL && dos(temaL, i)])
  else seis("cumplida", (i) => [[...R(r), per(i)], dos(r, i)])
  if (desc) seis("presente", (i) => [[...R(r), per(i, i === 2 ? p.descriptivo.el : i === 5 ? p.descriptivo.ellos : p.personas[i])], i === 4 && dos(r, i)])
  else seis("presente", (i) => [tema && [...T(tema), salto, per(i)], i === 4 && tema && p.opcion2.ustedes && [...T(tema), salto, per(i, p.opcion2.ustedes)]])
  seis("proceso", (i) => [temaL && [...T(temaL), { texto: p.seEsta, clave: "seEsta" }, per(i, i === 2 ? p.seEstaEl : i === 5 ? p.seEstaEllos : p.personas[i])]])
  // Él / ella: -ça' si lo estoy viendo (Uuça', se está muriendo); -çk si no lo vi y ya pasó (Uuçk, se estaba muriendo).
  pon("noVisto", "3s", temaL && p.seEstaEl !== p.personas[2] && [...T(temaL), { texto: p.seEsta, clave: "seEsta" }, per(2)])
  seis("costumbre", (i) => [tema && [...T(tema), salto, ...partir(p.pasado[i]!, "pasado", i, p)]])
  seis("lejano", (i) => [conVocal("lejano") ? tema && [...T(tema), ...partir(p.pasado[i]!, "pasado", i, p)] : [...R(r), ...partir(p.pasado[i]!, "pasado", i, p)]])
  seis("reciente", (i) => [[...R(r), { texto: p.reciente, clave: "reciente" }, per(i)]])
  seis("negacion", (i) => [[...R(r), ...(desc && i === 2 ? [{ texto: p.negacionDescriptivoEl, clave: "negacion" as const, persona: "3s" as const }] : partir(p.negacion[i]!, "negacion", i, p))]])
  seis("querer", (i) => [conVocal("querer") ? tema && [...T(tema), ...partir(p.quiere[i]!, "quiere", i, p)] : [...R(anteC), ...partir(p.quiere[i]!, "quiere", i, p)]])
  // No quiere: … + wẽe + la negación; con él / ella, -me' como en los descriptivos (wẽeme').
  const wee = partir(p.quiere[0], "quiere", 0, p)[0]!
  const noQ = (i: number): Pieza[] => [{ texto: wee.texto, clave: "quiere" }, ...(i === 2 ? [{ texto: p.negacionDescriptivoEl, clave: "negacion" as const, persona: "3s" as const }] : partir(p.negacion[i]!, "negacion", i, p))]
  const baseQuerer = conVocal("querer") ? tema && T(tema) : R(anteC)
  seis("noQuerer", (i) => [baseQuerer && [...baseQuerer, ...noQ(i)]])
  // No lo hizo hace poco / ayer: raíz + mee + el tiempo (dehmeetxi'th, dehmeeku'th).
  const mee = partir(p.negacion[0], "negacion", 0, p)[0]!
  seis("noReciente", (i) => [[...R(r), mee, { texto: p.reciente, clave: "reciente" }, per(i)]])
  seis("noLejano", (i) => [[...R(r), mee, ...partir(p.pasado[i]!, "pasado", i, p)]])
  // Preguntas: solo las personas confirmadas; las demás quedan vacías en el perfil.
  const preg = (t: string, i: number): Pieza | null => (t ? { texto: t, clave: "pregunta", persona: PERSONAS_VERBO[i]![0] } : null)
  const dobleP = r.endsWith("p") // u'p + pa'g: la unión no está confirmada
  seis("preguntaCumplida", (i) => { const q = preg(p.pregunta[i]!, i); return [!desc && !dobleP && q && [...R(r), q]] })
  seis("preguntaPresente", (i) => {
    const q = preg(desc ? p.preguntaEstado[i]! : p.pregunta[i]!, i)
    return [q && (desc ? !dobleP && [...R(r), q] : tema && [...T(tema), q])]
  })
  seis("preguntaQuerer", (i) => { const q = preg(p.preguntaEstado[i]!, i); return [q && baseQuerer && [...baseQuerer, { texto: wee.texto, clave: "quiere" }, q]] })
  pon("va", "1s", temaL && p.vaAYo && [...T(temaL), per(0, p.vaAYo)])
  seis("futuro", (i) => [tema && [...T(tema), ...partir(p.futuro[i]!, "futuro", i, p)]])
  pon("invitacion", null, temaL && [...T(temaL), { texto: p.invitacion, clave: "invitacion" }])
  const ordenes = ordenDe(r, p).map((o): Pieza[] => {
    const con = [`${p.orden}a${r}`, `${p.orden}${r}`].find((x) => x === o)
    const n = con ? o.length - r.length : p.orden && o.startsWith(p.orden) ? p.orden.length : 1
    return [{ texto: o.slice(0, n), clave: "orden" }, { texto: o.slice(n), clave: "raiz" }]
  })
  pon("orden", "2s", ...ordenes)
  pon("orden", "2p", ...ordenes.map((o) => [...o, { texto: p.ordenPlural, clave: "ordenPlural" as const }]))
  pon("prohibicion", null, conVocal("prohibicion") ? tema && [...T(tema), { texto: p.prohibitivo, clave: "prohibitivo" }] : [...R(anteC), { texto: p.prohibitivo, clave: "prohibitivo" }])
  // A dormir, a pintar: raíz sin cambios + ya'.
  pon("a", null, p.aVerbo && [...R(r), { texto: p.aVerbo, clave: "aVerbo" }])
  // Aprendiendo, durmiendo: raíz sin cambios + n (Piiyn, Dehn).
  pon("gerundio", null, p.gerundio && [...R(r), { texto: p.gerundio, clave: "gerundio" }])
  // No sale de una regla: solo lo que el equipo haya dicho (Jiini'thk, debo saber).
  PERSONAS_VERBO.forEach(([k]) => pon("deber", k))
  pon("agente", null, [...R(anteC), { texto: p.agente, clave: "agente" }])

  if (sospechosas.length) avisos.push(`Quedan tres vocales iguales seguidas y no se publican: ${[...new Set(sospechosas)].slice(0, 4).join(", ")}${sospechosas.length > 4 ? "…" : ""}. Falta confirmar cómo se dicen.`)
  return { raizAnteVocal: anteV, tema, temaLargo: temaL, formas: out, avisos }
}
