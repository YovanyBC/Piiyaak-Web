/**
 * Verbos en Kwẽe Zi'j — reglas confirmadas por el equipo PIIYAAK (hablante de
 * Wila, 30-12-2026). Las formas que no aparecen en los ejemplos confirmados
 * salen con un aviso: son una propuesta y, si un hablante dice otra cosa,
 * vale lo que dice el hablante.
 */

export type Persona = "1s" | "2s" | "3s" | "1p" | "2p" | "3p"
/** Cómo ocurre la acción. */
export type Aspecto =
  | "CUMPLIDA" // acaba de: dehth
  | "PRESENTE" // lo hace: dehe'th
  | "PROCESO" // en proceso, con principio y final: deheçth
  | "POSICION" // ya está en la posición: dehn ũsth
  | "COSTUMBRE" // costumbre o «estaba haciendo»: dehe'ku'th
  | "PASADO_DESC" // pasado cumplido de descriptivos: u'puku'th
/** Cuándo pasó (solo con «acaba de» y con los descriptivos). */
export type Tiempo = "" | "RECIENTE" | "LEJANO"

export type VerboKwe = { raiz: string; clase: "ACCION" | "DESCRIPTIVO"; vocal?: string | null }
export type OpcionesKwe = { persona: Persona; aspecto: Aspecto; tiempo?: Tiempo; neg?: boolean; querer?: boolean; pues?: boolean }
export type Pieza = { f: string; g: string }
export type ResultadoKwe = { forma: string; piezas: Pieza[]; reglas: string[]; avisos: string[] }

export const PERSONAS_KWE: [Persona, string][] = [
  ["1s", "yo"],
  ["2s", "tú"],
  ["3s", "él / ella"],
  ["1p", "nosotros"],
  ["2p", "ustedes"],
  ["3p", "ellos / ellas"],
]
export const ASPECTOS_KWE: [Aspecto, string][] = [
  ["CUMPLIDA", "acaba de (cumplida)"],
  ["PRESENTE", "lo hace (presente)"],
  ["PROCESO", "en proceso (con principio y final)"],
  ["POSICION", "ya está en la posición (-n ũs)"],
  ["COSTUMBRE", "costumbre o «estaba haciendo»"],
  ["PASADO_DESC", "pasado cumplido (descriptivos)"],
]
export const TIEMPOS_KWE: [Tiempo, string][] = [
  ["", "sin marca (ahora)"],
  ["RECIENTE", "pasado reciente (-txi', por estudiar)"],
  ["LEJANO", "pasado lejano (-ku', por estudiar)"],
]

const NASALES = "ãẽĩõũ"
const norm = (s: string) => s.normalize("NFC").replace(/[’´`ʼ‘]/g, "'").toLocaleLowerCase("es").trim()
/** ¿La raíz termina en vocal nasal? Se miran las vocales finales: wẽe sí; wẽz y ũ' no. */
const terminaEnNasal = (s: string) => [...(s.match(/[aeiouãẽĩõũ]+$/)?.[0] ?? "")].some((c) => NASALES.includes(c))

/** Terminaciones de persona. */
function persona(p: Persona, clase: VerboKwe["clase"]): string {
  if (p === "3s") return clase === "DESCRIPTIVO" ? "a'" : "k"
  if (p === "3p") return clase === "DESCRIPTIVO" ? "ta'" : "ç"
  return { "1s": "th", "2s": "g", "1p": "tha'w", "2p": "i'w" }[p]
}

/** La nasal de la raíz pasa a la terminación: wẽe + tha'w → wẽethã'w, wẽe + ta' → wẽetã' (wẽea' no cambia). */
const nasalizar = (t: string) => (t === "tha'w" || t === "ta'" ? t.replace("a'", "ã'") : t)

/** Después de ku': ku'th, ku'g, kuk, ktha'w, ku'w, kuç. */
const TRAS_KU: Record<Persona, [string, string]> = {
  "1s": ["ku'", "th"],
  "2s": ["ku'", "g"],
  "3s": ["ku", "k"],
  "1p": ["k", "tha'w"],
  "2p": ["ku'", "w"],
  "3p": ["ku", "ç"],
}

/** Raíz con su vocal propia (deh → dehe, uwe → uwe). Raíces que cambian, según los ejemplos confirmados. */
export const IRREGULARES: Record<string, string> = {
  sxihka: "sxika", // sxika'th
  yahy: "yaayi", // yaayi'k
  "u'j": "u'jwe", // u'jwe'th
  "ũ'": "ũ'wẽ", // ũ'wẽ'ku'th
  jii: "jiyu", // jiyu- (entender)
}
const CONFIRMADAS = new Set(["deh", "theg", "thẽg", "ku'j", "piiy", "isa", "uh", "sxihka", "yahy", "fxi'z", "we'w", "u'j", "pweese'j", "uwe", "ũ'", "u'p", "ũs", "ji'p", "jii", "aph", "wẽe", "wẽz"])

export function raizConVocal(raiz: string, vocal: string | null | undefined): string | null {
  const r = norm(raiz)
  if (IRREGULARES[r]) return IRREGULARES[r]!
  if (!vocal) return null
  return r.endsWith(vocal) ? r : r + vocal
}

/** Raíz ante querer: la h final se vuelve vocal larga (deh → dee, yahy → yaay). */
export function raizAnteQuerer(raiz: string): string {
  const r = norm(raiz)
  const m1 = r.match(/^(.*[aeiou])h$/)
  if (m1) return m1[1]! + m1[1]!.slice(-1)
  const m2 = r.match(/^(.*([aeiou]))h([yw])$/)
  if (m2) return m2[1]! + m2[2]! + m2[3]!
  return r
}

export function formarVerboKwe(v: VerboKwe, o: OpcionesKwe): ResultadoKwe {
  const raiz = norm(v.raiz)
  const desc = v.clase === "DESCRIPTIVO"
  const piezas: Pieza[] = []
  const reglas: string[] = []
  const avisos: string[] = []
  const tiempo = o.tiempo ?? ""
  const p = o.persona
  if (!CONFIRMADAS.has(raiz)) avisos.push("Este verbo no está entre los ejemplos confirmados: revisa la forma con un hablante.")

  // Querer: raíz + wẽe + persona (wẽe funciona como descriptivo y con nasal).
  if (o.querer) {
    const base = raizAnteQuerer(raiz)
    if (base !== raiz) reglas.push(`Ante querer, la h final se vuelve vocal larga: ${raiz} → ${base}.`)
    piezas.push({ f: base, g: "RAÍZ" })
    let fin: string
    if (p === "3s" && !o.neg) {
      piezas.push({ f: "wẽ'", g: "VOL+3S" })
      reglas.push("Con él / ella, wẽe + a' se dice wẽ' (deewẽ').")
      fin = ""
    } else {
      piezas.push({ f: "wẽe", g: "VOL" })
      if (o.neg) piezas.push({ f: p === "3s" ? "me'" : "mee", g: "NEG" })
      fin = p === "3s" && o.neg ? "" : persona(p, "DESCRIPTIVO")
      if (fin && !o.neg) fin = nasalizar(fin)
      if (o.neg) avisos.push("Querer con negación no está en los ejemplos confirmados.")
    }
    if (fin) piezas.push({ f: fin, g: p.toUpperCase() })
    if (tiempo || o.aspecto !== "CUMPLIDA") avisos.push("Con querer solo se forma el presente (deewẽeth).")
    return cerrar(piezas, reglas, avisos, o.pues)
  }

  const conVocal = raizConVocal(raiz, v.vocal)
  const necesitaVocal = ["PRESENTE", "PROCESO", "COSTUMBRE", "PASADO_DESC"].includes(o.aspecto)
  if (necesitaVocal && !conVocal) {
    avisos.push("Falta la vocal propia de este verbo.")
    return { forma: "", piezas, reglas, avisos }
  }
  const nasal = terminaEnNasal(raiz)
  const fin = (t: string) => (nasal ? nasalizar(t) : t)

  switch (o.aspecto) {
    case "CUMPLIDA": {
      piezas.push({ f: raiz, g: "RAÍZ" })
      if (desc) reglas.push("En los descriptivos, raíz + persona es el presente (u'pth, u'pa').")
      else reglas.push("Acaba de (acción cumplida): raíz + persona.")
      if (o.neg) {
        const n = desc && p === "3s" && !tiempo ? "me'" : "mee"
        piezas.push({ f: n, g: "NEG" })
        if (n === "me'") {
          reglas.push("Con él / ella en descriptivos, la negación es -me' (u'pme').")
          return cerrar(piezas, reglas, avisos, o.pues)
        }
      }
      if (tiempo === "RECIENTE") {
        piezas.push({ f: "txi'", g: "REC" })
        piezas.push({ f: p === "3s" ? "k" : p === "3p" ? "ç" : persona(p, "ACCION"), g: p.toUpperCase() })
        if (!["1s", "3s"].includes(p)) avisos.push("Con -txi' solo están confirmadas yo y él / ella (dehtxi'th, dehtxi'k).")
      } else if (tiempo === "LEJANO") {
        const [ku, per] = TRAS_KU[p]
        piezas.push({ f: ku, g: "LEJ" }, { f: per, g: p.toUpperCase() })
        reglas.push("Con -ku': ku'th, ku'g, kuk, ktha'w, ku'w, kuç (se escribe kuk aunque tras j suene khuk).")
      } else {
        const t = persona(p, v.clase)
        piezas.push({ f: fin(t), g: p.toUpperCase() })
        if (nasal && t !== fin(t)) reglas.push("La nasal de la raíz pasa a la terminación (wẽethã'w, wẽetã').")
      }
      break
    }
    case "PRESENTE": {
      piezas.push({ f: conVocal!, g: "RAÍZ+VOCAL" }, { f: "'", g: "PRES" }, { f: fin(persona(p, "ACCION")), g: p.toUpperCase() })
      reglas.push("Lo hace: vocal propia + ' + persona, en todas las personas.")
      if (desc) avisos.push("Los descriptivos dicen el presente sin saltillo (u'pth, u'pa').")
      if (o.neg) avisos.push("La negación con «lo hace» no está en los ejemplos confirmados.")
      if (tiempo) avisos.push("El tiempo solo se marca con «acaba de» y con los descriptivos.")
      break
    }
    case "PROCESO": {
      piezas.push({ f: conVocal!, g: "RAÍZ+VOCAL" }, { f: "ç", g: "PROC" }, { f: persona(p, "ACCION"), g: p.toUpperCase() })
      reglas.push("En proceso, con principio y final: vocal + ç + persona (deheçth).")
      if (p !== "1s") avisos.push("En proceso solo está confirmada la forma de yo.")
      break
    }
    case "POSICION": {
      piezas.push({ f: raiz + "n", g: "RAÍZ+N" }, { f: "ũs", g: "ŨS" }, { f: persona(p, "DESCRIPTIVO"), g: p.toUpperCase() })
      reglas.push("Ya está en la posición: -n + ũs (dehn ũsth, ya estoy acostado durmiendo).")
      if (p !== "1s") avisos.push("Solo está confirmada la forma de yo.")
      return { forma: `${raiz}n ũs${persona(p, "DESCRIPTIVO")}`, piezas, reglas, avisos }
    }
    case "COSTUMBRE": {
      const [ku, per] = TRAS_KU[p]
      piezas.push({ f: conVocal!, g: "RAÍZ+VOCAL" }, { f: "'", g: "CONT" }, { f: ku, g: "KU" }, { f: per, g: p.toUpperCase() })
      reglas.push("Costumbre o «estaba haciendo»: vocal + ' + ku' + persona (dehe'ku'th, u'pu'kuk).")
      break
    }
    case "PASADO_DESC": {
      const [ku, per] = TRAS_KU[p]
      piezas.push({ f: conVocal!, g: "RAÍZ+VOCAL" }, { f: ku, g: "KU" }, { f: per, g: p.toUpperCase() })
      reglas.push("Pasado cumplido de los descriptivos: vocal + ku' + persona (u'puku'th, ji'puku'th).")
      if (!desc) avisos.push("Esta forma es de los verbos descriptivos.")
      break
    }
  }
  if (o.neg && o.aspecto !== "CUMPLIDA") avisos.push("La negación solo está confirmada con «acaba de» y con los descriptivos.")
  return cerrar(piezas, reglas, avisos, o.pues)
}

function cerrar(piezas: Pieza[], reglas: string[], avisos: string[], pues?: boolean): ResultadoKwe {
  if (pues) {
    piezas.push({ f: "tx", g: "PUES" })
    reglas.push("-tx al final: pues (dehe'thtx).")
  }
  // Une las piezas; el saltillo no se repite (uwe + ' + …).
  let forma = ""
  for (const x of piezas) {
    if (x.f === "'" && forma.endsWith("'")) continue
    forma += x.f
  }
  if (forma) forma = forma.charAt(0).toLocaleUpperCase("es") + forma.slice(1)
  return { forma, piezas, reglas, avisos }
}

/** Nombre corto de cada pieza, para mostrarla. */
export const NOMBRE_PIEZA_KWE: Record<string, string> = {
  RAÍZ: "raíz",
  "RAÍZ+VOCAL": "raíz + vocal propia",
  "RAÍZ+N": "raíz + n",
  ŨS: "ũs (estar en la posición)",
  PRES: "lo hace (')",
  CONT: "' (en curso)",
  PROC: "en proceso (ç)",
  KU: "ku' (costumbre / antes)",
  LEJ: "pasado lejano (ku')",
  REC: "pasado reciente (txi')",
  NEG: "no",
  VOL: "querer (wẽe)",
  "VOL+3S": "quiere (wẽ')",
  PUES: "pues (tx)",
  "1S": "yo",
  "2S": "tú",
  "3S": "él / ella",
  "1P": "nosotros",
  "2P": "ustedes",
  "3P": "ellos / ellas",
}
