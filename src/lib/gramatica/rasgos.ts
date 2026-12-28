/**
 * Rasgos de una forma (persona, tiempo, modo…) en palabras, y lo que propone
 * el motor de gramática para esos rasgos. Todo lo que sale del motor es una
 * propuesta: si un hablante dijo otra cosa, gana el hablante.
 */
import { DISTANCIAS, FASES, PERSONAS, formarVerbo } from "./motor"

export type Rasgos = Record<string, unknown> & { raiz?: string }

const MODOS_ES: Record<string, string> = {
  IMP: "orden",
  PROH: "prohibición (no …)",
  EXH: "invitación (vamos a …)",
  FUT: "futuro",
  INCI: "empieza a …",
}
const DER_ES: Record<string, string> = { FACT: "hacer que …", REF: "a sí mismo", RECI: "mutuamente" }

/** «yo · hace un tiempo · no» a partir de los rasgos guardados. */
export function describirRasgos(r: Rasgos | null | undefined): string {
  if (!r) return ""
  const partes: string[] = []
  const persona = typeof r.persona === "string" ? (PERSONAS as Record<string, string>)[r.persona] : null
  if (persona) partes.push(persona)
  if (r.neg) partes.push("negación")
  if (typeof r.modo === "string" && MODOS_ES[r.modo]) partes.push(MODOS_ES[r.modo]!)
  if (typeof r.dist === "string") {
    const d = (DISTANCIAS as Record<string, { es: string }>)[r.dist]
    if (d) partes.push(`pasado: ${d.es}`)
  }
  if (typeof r.fase === "string") {
    const f = (FASES as Record<string, { es: string }>)[r.fase]
    if (f) partes.push(f.es)
  }
  if (r.vol === "VOL") partes.push("quiere …")
  if (r.vol === "DES") partes.push("quisiera …")
  if (r.impf) partes.push("habitual")
  if (r.continuo) partes.push("en curso en el pasado")
  if (typeof r.der === "string" && DER_ES[r.der]) partes.push(DER_ES[r.der]!)
  if (r.nominal) partes.push("como nombre (el que …)")
  return partes.join(" · ")
}

/** Forma que arma el motor para esos rasgos, o null si no puede. */
export function propuestaMotor(r: Rasgos | null | undefined, perfil: "wila" | "general" = "wila"): string | null {
  if (!r || typeof r.raiz !== "string" || !r.raiz.trim()) return null
  try {
    const res = formarVerbo({ ...r }, perfil) as { forma?: string }
    return res?.forma ?? null
  } catch {
    return null
  }
}

const norm = (s: string) => s.normalize("NFC").replace(/[’´`ʼ]/g, "'").toLocaleLowerCase("es").trim()

/** ¿Lo que dijo el hablante coincide con lo que propone el motor? */
export function coincideConMotor(forma: string, propuesta: string | null): boolean | null {
  if (!propuesta) return null
  return norm(forma) === norm(propuesta)
}
