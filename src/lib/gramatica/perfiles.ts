/**
 * Terminaciones de los verbos por territorio. El conjugador es uno solo; lo que
 * cambia de un territorio a otro (personas, tiempos, negación…) está aquí o en
 * la tabla PerfilVerbal, que edita el equipo desde el panel.
 *
 * Un territorio en «plantilla» hereda de otro solo para tener de dónde partir:
 * sus formas se ven en el panel y nunca se publican como si fueran suyas.
 */
import { normalizaForma } from "@/lib/nasa-yuwe/normaliza"

/** yo, tú, él/ella, nosotros, ustedes, ellos. */
export type Seis = [string, string, string, string, string, string]

export type PerfilVerbal = {
  personas: Seis
  /** Otra manera de decir tú y ustedes: -i'g, -i'w. */
  opcion2: { tu: string; ustedes: string }
  saltillo: string
  /** Se está …-ando: pieza entre el tema largo y la persona; con ellos puede no llevar persona. */
  seEsta: string
  /** Él / ella, cuando se está viendo: -ça'. Lo que no se vio lleva la persona (-çk). */
  seEstaEl: string
  seEstaEllos: string
  pasado: Seis
  reciente: string
  negacion: Seis
  negacionDescriptivoEl: string
  quiere: Seis
  /** ¿…? Vacía = esa persona aún no está confirmada. */
  pregunta: Seis
  /** ¿…? con querer y con los descriptivos (wẽepa'thk). */
  preguntaEstado: Seis
  futuro: Seis
  vaAYo: string
  invitacion: string
  prohibitivo: string
  agente: string
  /** A dormir, a pintar: raíz + ya'. */
  aVerbo: string
  /** Haciéndolo: raíz + n. */
  gerundio: string
  /** Orden: pieza inicial y la de ustedes. */
  orden: string
  ordenPlural: string
  /** ¿La m- se junta con la consonante? (Piiy → Biiy) */
  ordenFusion: boolean
  descriptivo: { el: string; ellos: string }
}

export type EstadoPerfil = "EN_USO" | "PLANTILLA"
export type PerfilGuardado = { estado: EstadoPerfil; heredaDe: string | null; cambios: Partial<PerfilVerbal> }
export type PerfilResuelto = { territorioId: string; estado: EstadoPerfil; heredaDe: string | null; perfil: PerfilVerbal; propios: (keyof PerfilVerbal)[] }

export const PERFIL_KWEE_ZIJ: PerfilVerbal = {
  personas: ["th", "g", "k", "tha'w", "w", "ç"],
  opcion2: { tu: "i'g", ustedes: "i'w" },
  saltillo: "'",
  seEsta: "ç",
  seEstaEl: "a'",
  seEstaEllos: "",
  pasado: ["ku'th", "ku'g", "kuk", "ktha'w", "ku'w", "kuç"],
  reciente: "txi'",
  negacion: ["meeth", "meeg", "meek", "meetha'w", "meei'w", "meeç"],
  negacionDescriptivoEl: "me'",
  quiere: ["wẽeth", "wẽeg", "wẽ'", "wẽetha'w", "wẽew", "wẽeta'"],
  pregunta: ["pa'thk", "pa'g", "", "pankha'w", "pa'w", ""],
  preguntaEstado: ["pa'thk", "pa'g", "", "pankha'w", "pa'w", ""],
  futuro: ["'n", "'ni'g", "'n", "'nkha'w", "'ni'w", "çn"],
  vaAYo: "th",
  invitacion: "k",
  prohibitivo: "nuu",
  agente: "nas",
  aVerbo: "ya'",
  gerundio: "n",
  orden: "m",
  ordenPlural: "we",
  ordenFusion: true,
  descriptivo: { el: "a'", ellos: "ta'" },
}

const INICIALES: Record<string, PerfilGuardado> = {
  wila: { estado: "EN_USO", heredaDe: null, cambios: {} },
  tierradentro: { estado: "PLANTILLA", heredaDe: "wila", cambios: {} },
  toribio: { estado: "PLANTILLA", heredaDe: "wila", cambios: {} },
}

const SEIS = ["personas", "pasado", "negacion", "quiere", "futuro", "pregunta", "preguntaEstado"] as const
const TEXTOS = ["saltillo", "seEsta", "seEstaEl", "seEstaEllos", "reciente", "negacionDescriptivoEl", "vaAYo", "invitacion", "prohibitivo", "agente", "aVerbo", "gerundio", "orden", "ordenPlural"] as const
/** Las que pueden quedar vacías sin que falte nada. */
const PUEDE_IR_VACIA = new Set<string>(["seEstaEllos", "saltillo", "vaAYo", "aVerbo", "gerundio"])

const pieza = (v: unknown, nombre: string, vacia = false): string => {
  if (typeof v !== "string") throw new Error(`«${nombre}»: falta la terminación.`)
  const t = normalizaForma(v).toLocaleLowerCase("es").replace(/^-+|-+$/g, "")
  if (!t && !vacia) throw new Error(`«${nombre}»: la terminación no puede quedar vacía.`)
  if (t.length > 12 || /\s/.test(t)) throw new Error(`«${nombre}»: «${t}» no parece una terminación.`)
  return t
}

/** Revisa lo que llega del panel; solo acepta campos conocidos. */
export function leerCambios(x: unknown): Partial<PerfilVerbal> {
  if (!x || typeof x !== "object" || Array.isArray(x)) throw new Error("Las terminaciones no se pueden leer.")
  const e = x as Record<string, unknown>
  const out: Partial<PerfilVerbal> = {}
  for (const k of SEIS) {
    if (e[k] === undefined) continue
    const v = e[k]
    if (!Array.isArray(v) || v.length !== 6) throw new Error(`«${k}»: van seis terminaciones (yo, tú, él, nosotros, ustedes, ellos).`)
    out[k] = v.map((t) => pieza(t, k, k === "pregunta" || k === "preguntaEstado")) as Seis
  }
  for (const k of TEXTOS) if (e[k] !== undefined) out[k] = pieza(e[k], k, PUEDE_IR_VACIA.has(k))
  if (e.opcion2 !== undefined) {
    const o = (e.opcion2 ?? {}) as Record<string, unknown>
    out.opcion2 = { tu: pieza(o.tu ?? "", "opcion2", true), ustedes: pieza(o.ustedes ?? "", "opcion2", true) }
  }
  if (e.descriptivo !== undefined) {
    const d = (e.descriptivo ?? {}) as Record<string, unknown>
    out.descriptivo = { el: pieza(d.el, "descriptivo"), ellos: pieza(d.ellos, "descriptivo") }
  }
  if (e.ordenFusion !== undefined) out.ordenFusion = e.ordenFusion === true
  return out
}

/** Perfil completo de un territorio: lo suyo sobre lo que hereda. Null si no hay nada para él. */
export function resolverPerfil(territorioId: string, guardados: Record<string, PerfilGuardado> = {}): PerfilResuelto | null {
  const de = (id: string) => guardados[id] ?? INICIALES[id]
  const propio = de(territorioId)
  if (!propio) return null
  const cadena: PerfilGuardado[] = []
  const vistos = new Set<string>()
  for (let id: string | null = territorioId; id && !vistos.has(id); id = de(id)?.heredaDe ?? null) {
    vistos.add(id)
    const p = de(id)
    if (p) cadena.unshift(p)
  }
  const perfil = cadena.reduce<PerfilVerbal>((a, p) => ({ ...a, ...p.cambios }), PERFIL_KWEE_ZIJ)
  return { territorioId, estado: propio.estado, heredaDe: propio.heredaDe, perfil, propios: Object.keys(propio.cambios) as (keyof PerfilVerbal)[] }
}
