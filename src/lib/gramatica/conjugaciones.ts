/**
 * Conjugaciones de un verbo para mostrarlas y buscarlas: las arma el
 * conjugador con las terminaciones del territorio y aquí se les pone el
 * significado en español. Son una propuesta: si un hablante dice otra cosa,
 * vale lo que dice.
 */
import { normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import { conjugarVerbo, PERSONAS_VERBO, TIEMPOS_VERBO, type DatosVerbo, type PersonaVerbo, type Pieza, type TiempoVerbo } from "./conjugador"
import { traducir } from "./espanol"
import { PERFIL_KWEE_ZIJ, type PerfilVerbal } from "./perfiles"

/** significado: en español si se sabe (aprendamos, vamos a aprender); si no, persona y nombre del grupo. */
export type Conjugacion = { forma: string; persona: string | null; significado: string; traducida?: boolean; tambien?: string[]; piezas?: Pieza[] }
export type GrupoConjugacion = { id: string; nombre: string; formas: Conjugacion[] }
export type VerboParaConjugar = { forma: string; claseVerbo: string | null; vocalImperfectivo: string | null; spanish?: string | null; verbo?: Partial<DatosVerbo> | null }

/** Raíz que se conjuga: la que diga la ficha; de «Mjĩi, majĩi», la primera. */
export const raizDe = (v: Pick<VerboParaConjugar, "forma" | "verbo">) => normalizaForma(v.verbo?.raiz || v.forma.split(",")[0]!)

export function conjugar(v: VerboParaConjugar, perfil: PerfilVerbal = PERFIL_KWEE_ZIJ): GrupoConjugacion[] {
  const clase = v.verbo?.clase ?? v.claseVerbo
  if (clase !== "ACCION" && clase !== "DESCRIPTIVO") return []
  const raiz = raizDe(v)
  if (!raiz || /\s/.test(raiz)) return []
  const r = conjugarVerbo(raiz, { ...v.verbo, clase, vocal: v.verbo?.vocal ?? v.vocalImperfectivo }, perfil)
  const nombres = Object.fromEntries(PERSONAS_VERBO) as Record<PersonaVerbo, string>
  return (Object.keys(TIEMPOS_VERBO) as TiempoVerbo[]).flatMap((id) => {
    const nombre = TIEMPOS_VERBO[id]
    const formas = r.formas
      .filter((f) => f.tiempo === id)
      .map((f): Conjugacion => ({
        forma: f.formas[0]!,
        persona: f.persona && nombres[f.persona],
        ...decir(v.spanish, clase, id, nombre, f.persona),
        ...(f.formas.length > 1 ? { tambien: f.formas.slice(1) } : {}),
        ...(f.piezas.length ? { piezas: f.piezas } : {}),
      }))
    return formas.length ? [{ id, nombre, formas }] : []
  })
}

/** «duermen» solo dice ustedes o ellos con la persona al lado. */
const AMBIGUAS = new Set<PersonaVerbo>(["3s", "2p", "3p"])
const TIEMPO_ES: Record<string, string> = { reciente: "pasado reciente", lejano: "pasado lejano", costumbre: "costumbre", noVisto: "no lo vi", noReciente: "pasado reciente", noLejano: "pasado lejano" }

function decir(spanish: string | null | undefined, clase: "ACCION" | "DESCRIPTIVO", grupo: TiempoVerbo, nombreGrupo: string, p: PersonaVerbo | null): Pick<Conjugacion, "significado" | "traducida"> {
  const persona = PERSONAS_VERBO.find(([k]) => k === p)?.[1] ?? null
  const es = spanish ? traducir(spanish, grupo, clase, p) : null
  if (!es) return { significado: [persona, nombreGrupo.toLocaleLowerCase("es").replace(/…( \(.*\))?$/, "")].filter(Boolean).join(" · ") }
  const notas = [p && AMBIGUAS.has(p) ? persona : null, TIEMPO_ES[grupo]].filter(Boolean)
  return { significado: notas.length ? `${es} (${notas.join(", ")})` : es, traducida: true }
}

/** ¿Es la misma forma? (para no repetir una que ya está registrada) */
export const mismaForma = (a: string, b: string) => normalizaForma(a).toLocaleLowerCase("es") === normalizaForma(b).toLocaleLowerCase("es")
