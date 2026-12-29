/**
 * Juegos de la familia (Kwẽe Zi'j): datos y reglas puras, sin React, para la
 * web y la app. Solo usa las palabras guardadas en parentesco.ts: nunca
 * inventa formas ni usa las que están «sin dato».
 */
import { elegirPalabra, PARES, TERMINOS, type Sexo, type Termino } from "./parentesco"

/** Colores comunes a los tres juegos. */
export const COLORES = {
  mismo: { fondo: "#D4E4D4", borde: "#496B55" }, // mismo sexo que quien habla
  contrario: { fondo: "#F3D9C8", borde: "#B96F4A" }, // sexo contrario
  relacion: { fondo: "#ECE2CC", borde: "#c4ac82" }, // se nombra por la relación
  yo: { fondo: "#173F35", borde: "#173F35" },
} as const
export type TipoColor = keyof typeof COLORES

type SexoPariente = "h" | "m" | null

/** Nudos del árbol: posición (viewBox 600×390), pariente y su sexo (si cuenta). */
export const NUDOS: { id: string; etiqueta: string; x: number; y: number; pariente: string | null; sexo: SexoPariente; nivel: 1 | 2 | 3 }[] = [
  { id: "abuelo", etiqueta: "Abuelo", x: 250, y: 30, pariente: "abuelo", sexo: null, nivel: 1 },
  { id: "abuela", etiqueta: "Abuela", x: 350, y: 30, pariente: "abuela", sexo: null, nivel: 1 },
  { id: "tioPe", etiqueta: "Esposo de la tía", x: 45, y: 115, pariente: "tio-pe", sexo: null, nivel: 3 },
  { id: "tiaP", etiqueta: "Tía (hermana del papá)", x: 140, y: 115, pariente: "tia-p", sexo: null, nivel: 3 },
  { id: "papa", etiqueta: "Papá", x: 255, y: 115, pariente: "papa", sexo: null, nivel: 1 },
  { id: "mama", etiqueta: "Mamá", x: 345, y: 115, pariente: "mama", sexo: null, nivel: 1 },
  { id: "tioP", etiqueta: "Tío (hermano del papá)", x: 460, y: 115, pariente: "tio-p", sexo: null, nivel: 3 },
  { id: "tiaPe", etiqueta: "Esposa del tío", x: 555, y: 115, pariente: "tia-pe", sexo: null, nivel: 3 },
  { id: "cunadaEH", etiqueta: "Esposa del hermano", x: 60, y: 205, pariente: "esposa-hermano", sexo: "m", nivel: 2 },
  { id: "hermano", etiqueta: "Hermano", x: 165, y: 205, pariente: "hermano", sexo: "h", nivel: 2 },
  { id: "yo", etiqueta: "Yo", x: 300, y: 205, pariente: null, sexo: null, nivel: 1 },
  { id: "hermana", etiqueta: "Hermana", x: 435, y: 205, pariente: "hermana", sexo: "m", nivel: 2 },
  { id: "cunadoEH", etiqueta: "Esposo de la hermana", x: 540, y: 205, pariente: "esposo-hermana", sexo: "h", nivel: 2 },
  { id: "nuera", etiqueta: "Nuera", x: 140, y: 290, pariente: "nuera", sexo: null, nivel: 3 },
  { id: "hijo", etiqueta: "Hijo", x: 240, y: 290, pariente: "hijo", sexo: null, nivel: 1 },
  { id: "hija", etiqueta: "Hija", x: 360, y: 290, pariente: "hija", sexo: null, nivel: 1 },
  { id: "yerno", etiqueta: "Yerno", x: 460, y: 290, pariente: "yerno", sexo: null, nivel: 3 },
  { id: "nieto", etiqueta: "Nieto", x: 240, y: 365, pariente: "nieto", sexo: null, nivel: 3 },
]

/** Líneas del árbol (de padres a hijos y entre esposos). */
export const LINEAS: [string, string][] = [
  ["abuelo", "abuela"],
  ["abuelo", "papa"],
  ["abuelo", "tiaP"],
  ["abuelo", "tioP"],
  ["tioPe", "tiaP"],
  ["tioP", "tiaPe"],
  ["papa", "mama"],
  ["papa", "hermano"],
  ["papa", "yo"],
  ["papa", "hermana"],
  ["cunadaEH", "hermano"],
  ["hermana", "cunadoEH"],
  ["yo", "hijo"],
  ["yo", "hija"],
  ["nuera", "hijo"],
  ["hija", "yerno"],
  ["hijo", "nieto"],
]

export function colorDeNudo(nudoId: string, sexoYo: Sexo): TipoColor {
  const n = NUDOS.find((x) => x.id === nudoId)
  if (!n || n.id === "yo") return "yo"
  if (!n.sexo) return "relacion"
  return (n.sexo === "h") === (sexoYo === "hombre") ? "mismo" : "contrario"
}

/** La palabra («mi») de un nudo para quien habla; null si no hay dato. */
export function palabraDeNudo(nudoId: string, sexoYo: Sexo): string | null {
  const n = NUDOS.find((x) => x.id === nudoId)
  if (!n?.pariente) return null
  return elegirPalabra(sexoYo, n.pariente, "mio").palabra
}

/** Nudos (con palabra) que entran en un nivel de «Arma el árbol». */
export function nudosDelNivel(nivel: 1 | 2 | 3, sexoYo: Sexo) {
  return NUDOS.filter((n) => n.pariente && n.nivel <= nivel).filter((n) => palabraDeNudo(n.id, sexoYo))
}

export type Pregunta = {
  id: string
  texto: string
  opciones: string[]
  correcta: string
  explicacion: string
  nudo: string | null
  sexoYo: Sexo
}

type Rng = () => number
const barajar = <T,>(a: T[], rng: Rng): T[] => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[b[i], b[j]] = [b[j]!, b[i]!]
  }
  return b
}
const unicos = (a: (string | null | undefined)[]) => [...new Set(a.filter((x): x is string => !!x))]

/** Arma las opciones: la correcta, primero los «errores que enseñan» y luego otras del mismo grupo. */
function opciones(correcta: string, primero: (string | null | undefined)[], resto: (string | null | undefined)[], rng: Rng, n = 4) {
  const malas = unicos([...primero, ...barajar(unicos(resto), rng)]).filter((x) => x !== correcta).slice(0, n - 1)
  return barajar([correcta, ...malas], rng)
}

const T = (id: string) => TERMINOS.find((t) => t.id === id) as Termino
const nudoDe = (pariente: string) => NUDOS.find((n) => n.pariente === pariente)?.id ?? null
const quien = (s: Sexo) => (s === "hombre" ? "Un hombre" : "Una mujer")
const eres = (s: Sexo) => (s === "hombre" ? "Eres hombre." : "Eres mujer.")
/** «a el …» → «al …». */
const alA = (t: string) => (t.startsWith("el ") ? `al ${t.slice(3)}` : `a ${t}`)
const otro = (s: Sexo): Sexo => (s === "hombre" ? "mujer" : "hombre")

const NIVEL1 = ["papa", "mama", "hijo", "hija", "abuelo", "abuela", "nieto", "bisnieto", "bisabuelo"]
const NIVEL2: { pariente: string; texto: string }[] = [
  { pariente: "hermano", texto: "tu hermano" },
  { pariente: "hermana", texto: "tu hermana" },
  { pariente: "esposo-hermana", texto: "el esposo de tu hermana" },
  { pariente: "hermano-esposa", texto: "el hermano de tu esposa" },
  { pariente: "esposa-hermano", texto: "la esposa de tu hermano" },
  { pariente: "hermana-esposo", texto: "la hermana de tu esposo" },
  { pariente: "hermano-esposo", texto: "el hermano de tu esposo" },
]
const NIVEL3: { id: string; texto: string }[] = [
  { id: "tio-p", texto: "el hermano de tu papá" },
  { id: "tia-pe", texto: "la esposa del hermano de tu papá" },
  { id: "tia-p", texto: "la hermana de tu papá" },
  { id: "tio-pe", texto: "el esposo de la hermana de tu papá" },
]

function preguntaNivel1(rng: Rng, i: number): Pregunta {
  const id = NIVEL1[Math.floor(rng() * NIVEL1.length)]!
  const t = T(id)
  const correcta = t.mio as string
  return {
    id: `n1-${i}-${id}`,
    texto: `¿Cómo se dice «${t.corto}»?`,
    opciones: opciones(correcta, [], NIVEL1.map((x) => T(x).mio), rng),
    correcta,
    explicacion: `${t.relacion} se dice ${correcta}.${t.suyo ? ` Para «su» o «de ustedes»: ${t.suyo}.` : ""}`,
    nudo: nudoDe(id),
    sexoYo: "hombre",
  }
}

function preguntaNivel2(rng: Rng, i: number): Pregunta {
  for (;;) {
    const p = NIVEL2[Math.floor(rng() * NIVEL2.length)]!
    const sexo: Sexo = rng() < 0.5 ? "hombre" : "mujer"
    const r = elegirPalabra(sexo, p.pariente, "mio")
    if (!r.palabra || !r.termino) continue
    const delOtro = elegirPalabra(otro(sexo), p.pariente, "mio").palabra
    const resto = TERMINOS.filter((t) => t.grupo === "hermanos").map((t) => t.mio)
    let explicacion = `${quien(sexo)} llama ${r.palabra} a ${p.texto.replace("tu ", "su ")}.`
    if (r.termino.id === "mismo") explicacion += ` ${r.palabra} es el hermano o la hermana del mismo sexo de quien habla.`
    else if (delOtro && delOtro !== r.palabra) explicacion += ` ${quien(otro(sexo))} diría ${delOtro}.`
    return {
      id: `n2-${i}-${p.pariente}-${sexo}`,
      texto: `${eres(sexo)} ¿Cómo llamas ${alA(p.texto)}?`,
      opciones: opciones(r.palabra, [delOtro], resto, rng),
      correcta: r.palabra,
      explicacion,
      nudo: nudoDe(p.pariente),
      sexoYo: sexo,
    }
  }
}

function preguntaNivel3(rng: Rng, i: number): Pregunta {
  const q = NIVEL3[Math.floor(rng() * NIVEL3.length)]!
  const t = T(q.id)
  const correcta = t.mio as string
  return {
    id: `n3-${i}-${q.id}`,
    texto: `¿Cómo llamas ${alA(q.texto)}?`,
    opciones: opciones(correcta, [t.suyo], NIVEL3.map((x) => T(x.id).mio), rng),
    correcta,
    explicacion: `${correcta}: ${t.relacion.toLowerCase()}.${t.suyo && t.suyo !== correcta ? ` Para «su» o «de ustedes» se dice ${t.suyo}.` : " No cambia con «su»."}`,
    nudo: nudoDe(q.id),
    sexoYo: "hombre",
  }
}

function preguntaNivel4(rng: Rng, i: number): Pregunta {
  const lista = TERMINOS.filter((t) => t.mio && t.suyo && t.mio !== t.suyo && t.grupo !== "hermanos")
  const t = lista[Math.floor(rng() * lista.length)]!
  const suyo = rng() < 0.5
  const correcta = (suyo ? t.suyo : t.mio) as string
  const detalle = t.relacion.includes(",") ? ` (${t.relacion.split(",").slice(1).join(",").trim()})` : ""
  return {
    id: `n4-${i}-${t.id}-${suyo ? "su" : "mi"}`,
    texto: suyo ? `¿Cómo se dice «su ${t.corto}» (de él o de ella)${detalle}?` : `¿Cómo se dice «mi ${t.corto}»${detalle}?`,
    opciones: opciones(correcta, [suyo ? t.mio : t.suyo], lista.flatMap((x) => [x.mio, x.suyo]), rng),
    correcta,
    explicacion: `Con «mi, nuestro, tu» se dice ${t.mio}; con «su» o «de ustedes», ${t.suyo}. La forma con «su» no sale de una regla: hay que aprenderla.`,
    nudo: nudoDe(t.id),
    sexoYo: "hombre",
  }
}

function preguntaNivel5(rng: Rng, i: number): Pregunta {
  const p = PARES[Math.floor(rng() * PARES.length)]!
  return {
    id: `n5-${i}-${p.id}`,
    texto: `¿Cómo se llama ${alA(p.relacion.charAt(0).toLowerCase() + p.relacion.slice(1))}, los dos juntos?`,
    opciones: opciones(p.palabra, [], PARES.map((x) => x.palabra), rng),
    correcta: p.palabra,
    explicacion: `${p.relacion}, juntos: ${p.palabra}.${p.nota ? ` ${p.nota}` : ""}`,
    nudo: null,
    sexoYo: "hombre",
  }
}

export const NIVELES = [
  { n: 1, nombre: "Padres, abuelos, hijos y nietos" },
  { n: 2, nombre: "Hermanos y cuñados" },
  { n: 3, nombre: "Tíos" },
  { n: 4, nombre: "Mi o su" },
  { n: 5, nombre: "Los dos juntos" },
] as const

/** Ronda de «¿Cómo lo llamo?» (10 preguntas, sin repetir seguidas). */
export function generarRonda(nivel: number, rng: Rng = Math.random, total = 10): Pregunta[] {
  const gen = [preguntaNivel1, preguntaNivel2, preguntaNivel3, preguntaNivel4, preguntaNivel5][Math.min(Math.max(nivel, 1), 5) - 1]!
  const out: Pregunta[] = []
  let intentos = 0
  while (out.length < total && intentos++ < 200) {
    const q = gen(rng, out.length)
    const prev = out[out.length - 1]
    if (prev && prev.correcta === q.correcta && prev.texto === q.texto) continue
    out.push(q)
  }
  return out
}

/** Estrellas al final de la ronda. */
export function estrellas(aciertos: number, total: number): number {
  const r = total ? aciertos / total : 0
  return r >= 0.9 ? 3 : r >= 0.7 ? 2 : r >= 0.5 ? 1 : 0
}

/** Parejas «mi / su» para la memoria (Penxũw no entra: no cambia). */
export const PAREJAS_MEMORIA: { id: string; mio: string; suyo: string; corto: string }[] = [
  "papa",
  "mama",
  "abuelo",
  "abuela",
  "tio-pe",
  "tia-p",
  "tio-p",
  "mismo",
  "hermana-h",
  "cunado-h",
  "cunado-x",
].map((id) => {
  const t = T(id)
  return { id, mio: t.mio as string, suyo: t.suyo as string, corto: t.corto ?? t.relacion.toLowerCase() }
})

/** Mazo de memoria: 6 parejas al azar → 12 tarjetas barajadas. */
export function mazoMemoria(rng: Rng = Math.random, parejas = 6) {
  const elegidas = barajar(PAREJAS_MEMORIA, rng).slice(0, parejas)
  return barajar(
    elegidas.flatMap((p) => [
      { clave: `${p.id}-mi`, pareja: p.id, texto: p.mio, dueno: "mi" as const },
      { clave: `${p.id}-su`, pareja: p.id, texto: p.suyo, dueno: "su" as const },
    ]),
    rng
  )
}

/** Tarjetas para imprimir (palabra grande, español pequeño). */
export function tarjetasImprimibles() {
  const t = TERMINOS.flatMap((x) => [
    x.mio ? { palabra: x.mio, es: `${x.relacion} (mi, tu)` } : null,
    x.suyo && x.suyo !== x.mio ? { palabra: x.suyo, es: `${x.relacion} (su, de ustedes)` } : null,
  ]).filter((x): x is { palabra: string; es: string } => !!x)
  return [...t, ...PARES.map((p) => ({ palabra: p.palabra, es: `${p.relacion} (juntos)` }))]
}


