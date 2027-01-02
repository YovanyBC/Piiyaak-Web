/**
 * Conjuga el español de la traducción: «Aprender» → aprendo, aprendamos… para
 * mostrar qué quiere decir cada conjugación del Nasa Yuwe. Cubre los verbos
 * regulares y los cambios de raíz de los verbos del diccionario. Personas:
 * yo, tú, él/ella, nosotros, ustedes, ellos.
 */
export type PersonaEs = "1s" | "2s" | "3s" | "1p" | "2p" | "3p"
const ORDEN: PersonaEs[] = ["1s", "2s", "3s", "1p", "2p", "3p"]
type Seis = [string, string, string, string, string, string]
type Verbo = { inf: string; reflexivo: boolean; presente: Seis; preterito: Seis; imperfecto: Seis; nosotros: string }

const lista = (s: string) => new Set(s.split(" "))
const IE = lista("pensar sembrar querer calentar cerrar despertar empezar comenzar sentir mentir defender entender perder tender extender encender negar regar atravesar remendar temblar sentar hervir apretar enterrar desenterrar gobernar recomendar divertir tropezar nevar sobrentender acertar quebrar fregar herir arrepentir preferir sugerir convertir")
const UE = lista("dormir contar mover morder moler torcer volver devolver envolver poder colgar descolgar soñar tostar mostrar encontrar probar volar doler llover morir cocer rodar rogar acostar almorzar soltar forzar acordar recordar costar sonar resolver remover revolver demostrar consolar tronar")
const EI = lista("pedir reír sonreír vestir desvestir servir seguir repetir freír medir perseguir conseguir elegir despedir derretir impedir corregir teñir")
/** Solo lo que no sale de las reglas. */
const ESPECIALES: Record<string, Partial<Pick<Verbo, "presente" | "preterito" | "imperfecto" | "nosotros">>> = {
  estar: { presente: ["estoy", "estás", "está", "estamos", "están", "están"], preterito: fuerte("estuv"), nosotros: "estemos" },
  tener: { presente: ["tengo", "tienes", "tiene", "tenemos", "tienen", "tienen"], preterito: fuerte("tuv"), nosotros: "tengamos" },
  saber: { presente: ["sé", "sabes", "sabe", "sabemos", "saben", "saben"], preterito: fuerte("sup"), nosotros: "sepamos" },
  ser: { presente: ["soy", "eres", "es", "somos", "son", "son"], preterito: ["fui", "fuiste", "fue", "fuimos", "fueron", "fueron"], imperfecto: ["era", "eras", "era", "éramos", "eran", "eran"], nosotros: "seamos" },
  ir: { presente: ["voy", "vas", "va", "vamos", "van", "van"], preterito: ["fui", "fuiste", "fue", "fuimos", "fueron", "fueron"], imperfecto: ["iba", "ibas", "iba", "íbamos", "iban", "iban"], nosotros: "vamos" },
  ver: { presente: ["veo", "ves", "ve", "vemos", "ven", "ven"], preterito: ["vi", "viste", "vio", "vimos", "vieron", "vieron"], imperfecto: ["veía", "veías", "veía", "veíamos", "veían", "veían"], nosotros: "veamos" },
  dar: { presente: ["doy", "das", "da", "damos", "dan", "dan"], preterito: ["di", "diste", "dio", "dimos", "dieron", "dieron"], nosotros: "demos" },
  hacer: { presente: ["hago", "haces", "hace", "hacemos", "hacen", "hacen"], preterito: ["hice", "hiciste", "hizo", "hicimos", "hicieron", "hicieron"], nosotros: "hagamos" },
  decir: { presente: ["digo", "dices", "dice", "decimos", "dicen", "dicen"], preterito: ["dije", "dijiste", "dijo", "dijimos", "dijeron", "dijeron"], nosotros: "digamos" },
  venir: { presente: ["vengo", "vienes", "viene", "venimos", "vienen", "vienen"], preterito: fuerte("vin"), nosotros: "vengamos" },
  poner: { presente: ["pongo", "pones", "pone", "ponemos", "ponen", "ponen"], preterito: fuerte("pus"), nosotros: "pongamos" },
  salir: { presente: ["salgo", "sales", "sale", "salimos", "salen", "salen"], nosotros: "salgamos" },
  traer: { presente: ["traigo", "traes", "trae", "traemos", "traen", "traen"], preterito: ["traje", "trajiste", "trajo", "trajimos", "trajeron", "trajeron"], nosotros: "traigamos" },
  caer: { presente: ["caigo", "caes", "cae", "caemos", "caen", "caen"], nosotros: "caigamos" },
  oír: { presente: ["oigo", "oyes", "oye", "oímos", "oyen", "oyen"], nosotros: "oigamos" },
  jugar: { presente: ["juego", "juegas", "juega", "jugamos", "juegan", "juegan"] },
  oler: { presente: ["huelo", "hueles", "huele", "olemos", "huelen", "huelen"] },
  andar: { preterito: fuerte("anduv") },
  querer: { preterito: fuerte("quis") },
  poder: { preterito: fuerte("pud") },
  reír: { presente: ["río", "ríes", "ríe", "reímos", "ríen", "ríen"], preterito: ["reí", "reíste", "rio", "reímos", "rieron", "rieron"], nosotros: "riamos" },
  freír: { presente: ["frío", "fríes", "fríe", "freímos", "fríen", "fríen"], preterito: ["freí", "freíste", "frio", "freímos", "frieron", "frieron"], nosotros: "friamos" },
  conducir: { preterito: ["conduje", "condujiste", "condujo", "condujimos", "condujeron", "condujeron"] },
}
function fuerte(r: string): Seis {
  return [`${r}e`, `${r}iste`, `${r}o`, `${r}imos`, `${r}ieron`, `${r}ieron`]
}

const REFLEXIVOS: Seis = ["me", "te", "se", "nos", "se", "se"]
const ultima = (r: string, de: string, a: string) => {
  const i = r.lastIndexOf(de)
  return i < 0 ? r : r.slice(0, i) + a + r.slice(i + 1)
}

/** «Pensar, recordar» → pensar; «Apoyarse» → apoyar (reflexivo). Null si no empieza por un infinitivo. */
export function infinitivo(traduccion: string): { inf: string; reflexivo: boolean } | null {
  const m = /^([a-záéíóúñü]*(?:ar|er|ir|ír))(se)?(?=$|[\s,;(])/.exec(traduccion.trim().toLocaleLowerCase("es"))
  return m ? { inf: m[1]!, reflexivo: Boolean(m[2]) } : null
}

export function conjugarEspanol(traduccion: string): Verbo | null {
  const b = infinitivo(traduccion)
  if (!b) return null
  const { inf, reflexivo } = b
  const t = inf.slice(-2).replace("í", "i") as "ar" | "er" | "ir"
  const r = inf.slice(0, -2)
  const fuerteDe = (x: string) =>
    IE.has(inf) ? ultima(x, "e", "ie") : UE.has(inf) ? ultima(x, "o", "ue") : EI.has(inf) ? ultima(x, "e", "i") : x
  const f = fuerteDe(r)
  const zc = /[aeiou]c$/.test(r) && t !== "ar" && !["cocer", "hacer", "decir"].includes(inf)
  const uir = /[^gq]u$/.test(r) && t === "ir"
  // yo: cojo, sigo, conozco, construyo…
  const raizYo = zc ? `${r.slice(0, -1)}zc` : t === "ar" ? f : uir ? `${f}y` : f.replace(/gu$/, "g").replace(/g$/, (x) => (/gu$/.test(r) ? x : "j")).replace(/c$/, "z")
  const s = uir ? `${f}y` : f
  const presente: Seis =
    t === "ar"
      ? [`${f}o`, `${f}as`, `${f}a`, `${r}amos`, `${f}an`, `${f}an`]
      : [`${raizYo}o`, `${s}es`, `${s}e`, t === "er" ? `${r}emos` : `${r}imos`, `${s}en`, `${s}en`]
  const ante = (x: string) => x.replace(/gu$/, "gü").replace(/c$/, "qu").replace(/g$/, "gu").replace(/z$/, "c")
  // -ir con cambio de raíz: durmió, pidió, sintió.
  const debil = t === "ir" ? (UE.has(inf) ? ultima(r, "o", "u") : IE.has(inf) || EI.has(inf) ? ultima(r, "e", "i") : r) : r
  const conY = t !== "ar" && /[aeou]$/.test(r) && !/[gq]u$/.test(r)
  const preterito: Seis =
    t === "ar"
      ? [`${ante(r)}é`, `${r}aste`, `${r}ó`, `${r}amos`, `${r}aron`, `${r}aron`]
      : [`${r}í`, conY && !uir ? `${r}íste` : `${r}iste`, `${debil}${conY ? "yó" : "ió"}`, conY && !uir ? `${r}ímos` : `${r}imos`, `${debil}${conY ? "yeron" : "ieron"}`, `${debil}${conY ? "yeron" : "ieron"}`]
  const imperfecto: Seis =
    t === "ar"
      ? [`${r}aba`, `${r}abas`, `${r}aba`, `${r}ábamos`, `${r}aban`, `${r}aban`]
      : [`${r}ía`, `${r}ías`, `${r}ía`, `${r}íamos`, `${r}ían`, `${r}ían`]
  const raizNos = zc ? raizYo : uir ? `${r}y` : debil.replace(/gu$/, "g").replace(/g$/, (x) => (/gu$/.test(r) ? x : "j")).replace(/c$/, "z")
  const e = ESPECIALES[inf]
  const v: Verbo = { inf: reflexivo ? `${inf}se` : inf, reflexivo, presente, preterito, imperfecto, nosotros: t === "ar" ? `${ante(r)}emos` : `${raizNos}amos`, ...e }
  if (reflexivo) {
    const con = (x: Seis) => x.map((y, i) => `${REFLEXIVOS[i]} ${y}`) as Seis
    v.presente = con(v.presente)
    v.preterito = con(v.preterito)
    v.imperfecto = con(v.imperfecto)
    // apoyemos + nos → apoyémonos
    v.nosotros = v.nosotros.replace(/([ae])mos$/, (_m, x: string) => `${x === "a" ? "á" : "é"}monos`)
  }
  return v
}

const QUIERO: Seis = ["quiero", "quieres", "quiere", "queremos", "quieren", "quieren"]
const ACABO: Seis = ["acabo", "acabas", "acaba", "acabamos", "acaban", "acaban"]
const ESTOY: Seis = ["estoy", "estás", "está", "estamos", "están", "están"]

const DEBO: Seis = ["debo", "debes", "debe", "debemos", "deben", "deben"]
const ESTABA: Seis = ["estaba", "estabas", "estaba", "estábamos", "estaban", "estaban"]
/** aprendiendo, durmiendo, leyendo, apoyándose. */
function gerundio(v: Verbo): string {
  const inf = v.reflexivo ? v.inf.replace(/se$/, "") : v.inf
  const t = inf.slice(-2)
  const r = inf.slice(0, -2)
  const fijo: Record<string, string> = { ir: "yendo", poder: "pudiendo", decir: "diciendo", venir: "viniendo", "reír": "riendo", "freír": "friendo", ver: "viendo" }
  const debil = t === "ar" || t === "er" ? r : UE.has(inf) ? ultima(r, "o", "u") : IE.has(inf) || EI.has(inf) ? ultima(r, "e", "i") : r
  const g = fijo[inf] ?? (t === "ar" ? `${r}ando` : /[aeou]$/.test(debil) && !/[gq]u$/.test(debil) ? `${debil}yendo` : `${debil}iendo`)
  return v.reflexivo ? `${g.replace(/ando$/, "ándo").replace(/endo$/, "éndo")}se` : g
}

/** Futuros que cambian la raíz. */
const FUTURO: Record<string, string> = { tener: "tendr", venir: "vendr", poner: "pondr", salir: "saldr", poder: "podr", saber: "sabr", querer: "querr", hacer: "har", decir: "dir" }
function futuro(v: Verbo): Seis {
  const inf = v.reflexivo ? v.inf.replace(/se$/, "") : v.inf
  const r = FUTURO[inf] ?? inf.replace(/ír$/, "ir")
  return (["é", "ás", "á", "emos", "án", "án"] as Seis).map((t, i) => `${v.reflexivo ? `${REFLEXIVOS[i]} ` : ""}${r}${t}`) as Seis
}

/** Traducción de una conjugación. `grupo` = el id de conjugaciones.ts. */
export function traducir(traduccion: string, grupo: string, clase: "ACCION" | "DESCRIPTIVO", persona: PersonaEs | null): string | null {
  const v = conjugarEspanol(traduccion)
  if (!v) return null
  const i = persona ? ORDEN.indexOf(persona) : 0
  const infConPersona = v.reflexivo ? v.inf.replace(/se$/, REFLEXIVOS[i]!) : v.inf
  switch (grupo) {
    case "cumplida":
      return `${ACABO[i]} de ${infConPersona}`
    case "presente":
      return v.presente[i]!
    case "proceso":
      return `${ESTOY[i]} en proceso de ${infConPersona}`
    case "costumbre":
      return v.imperfecto[i]!
    case "pasado":
    case "lejano":
    case "reciente":
      return v.preterito[i]!
    case "querer":
      return `${QUIERO[i]} ${infConPersona}`
    case "va":
      return `voy a ${infConPersona}`
    case "futuro":
      return futuro(v)[i]!
    case "negacion":
      return clase === "DESCRIPTIVO" ? `no ${v.presente[i]}` : `no ${v.preterito[i]}`
    case "noVisto":
      return v.reflexivo ? `se ${ESTABA[i]} ${gerundio(v).replace(/ándose$/, "ando").replace(/éndose$/, "endo")}` : `${ESTABA[i]} ${gerundio(v)}`
    case "gerundio":
      return gerundio(v)
    case "deber":
      return `${DEBO[i]} ${infConPersona}`
    case "a":
      return `a ${v.inf}`
    case "noQuerer":
      return `no ${QUIERO[i]} ${infConPersona}`
    case "noReciente":
    case "noLejano":
      return `no ${v.preterito[i]}`
    case "preguntaCumplida":
      return `¿${v.preterito[i]}?`
    case "preguntaPresente":
      return `¿${v.presente[i]}?`
    case "preguntaQuerer":
      return `¿${QUIERO[i]} ${infConPersona}?`
    case "agente":
      return `el que ${v.presente[2]}`
    case "invitacion":
      return `${v.nosotros}, vamos a ${v.reflexivo ? v.inf.replace(/se$/, "nos") : v.inf}`
    default:
      return null // órdenes: se dicen con su nombre
  }
}
