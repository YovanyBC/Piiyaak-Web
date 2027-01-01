/**
 * Conjugaciones de un verbo de Kwẽe Zi'j, armadas con las reglas confirmadas
 * (verbos-kwe) y la invitación del motor (Yahy → Yaayiik, «pensemos»). Son una
 * propuesta: solo salen las combinaciones que las reglas cubren; lo que no
 * está confirmado para una persona o un tiempo no se arma.
 */
import { normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import { traducir } from "./espanol"
import { propuestaMotor } from "./rasgos"
import { formarVerboKwe, IRREGULARES, PERSONAS_KWE, type OpcionesKwe, type Persona } from "./verbos-kwe"

/** significado: en español si se sabe (aprendamos, vamos a aprender); si no, persona y nombre del grupo. */
export type Conjugacion = { forma: string; persona: string | null; significado: string; traducida?: boolean }
export type GrupoConjugacion = { id: string; nombre: string; formas: Conjugacion[] }
export type VerboParaConjugar = { forma: string; claseVerbo: string | null; vocalImperfectivo: string | null; spanish?: string | null }

type Fila = { id: string; nombre: string; o: Omit<OpcionesKwe, "persona"> }
const ACCION: Fila[] = [
  { id: "cumplida", nombre: "Acaba de…", o: { aspecto: "CUMPLIDA" } },
  { id: "presente", nombre: "Lo hace (presente)", o: { aspecto: "PRESENTE" } },
  { id: "proceso", nombre: "En proceso", o: { aspecto: "PROCESO" } },
  { id: "posicion", nombre: "Ya está en la posición", o: { aspecto: "POSICION" } },
  { id: "costumbre", nombre: "Costumbre o «estaba haciendo»", o: { aspecto: "COSTUMBRE" } },
  { id: "reciente", nombre: "Pasado reciente", o: { aspecto: "CUMPLIDA", tiempo: "RECIENTE" } },
  { id: "lejano", nombre: "Pasado lejano", o: { aspecto: "CUMPLIDA", tiempo: "LEJANO" } },
  { id: "negacion", nombre: "No", o: { aspecto: "CUMPLIDA", neg: true } },
  { id: "querer", nombre: "Quiere…", o: { aspecto: "CUMPLIDA", querer: true } },
]
const DESCRIPTIVO: Fila[] = [
  { id: "presente", nombre: "Presente", o: { aspecto: "CUMPLIDA" } },
  { id: "negacion", nombre: "No", o: { aspecto: "CUMPLIDA", neg: true } },
  { id: "pasado", nombre: "Pasado", o: { aspecto: "PASADO_DESC" } },
  { id: "costumbre", nombre: "Costumbre o «estaba haciendo»", o: { aspecto: "COSTUMBRE" } },
]
/** Aviso general del verbo: no descarta la forma, todo el cuadro ya dice «por confirmar». */
const AVISO_DEL_VERBO = /^Este verbo no está entre los ejemplos/

export function conjugar(v: VerboParaConjugar): GrupoConjugacion[] {
  if (v.claseVerbo !== "ACCION" && v.claseVerbo !== "DESCRIPTIVO") return []
  const raiz = normalizaForma(v.forma)
  if (!raiz || /\s/.test(raiz)) return []
  const base = { raiz, clase: v.claseVerbo, vocal: v.vocalImperfectivo } as const
  const grupos: GrupoConjugacion[] = []
  for (const f of v.claseVerbo === "ACCION" ? ACCION : DESCRIPTIVO) {
    const formas = PERSONAS_KWE.flatMap(([p, nombre]) => {
      const r = formarVerboKwe(base, { ...f.o, persona: p })
      if (!r.forma || r.avisos.some((a) => !AVISO_DEL_VERBO.test(a))) return []
      // Tres vocales iguales seguidas (Jii + i'w): la unión no está confirmada.
      if (/([aeiou])\1\1/i.test(r.forma)) return []
      return [{ forma: r.forma.charAt(0).toLocaleUpperCase("es") + r.forma.slice(1), persona: nombre, ...decir(v, f.id, f.nombre, p, nombre) }]
    })
    if (formas.length) grupos.push({ id: f.id, nombre: f.nombre, formas })
  }
  const invita = invitacion(raiz, v)
  if (invita) grupos.push({ id: "invitacion", nombre: "Invitación (vamos a…)", formas: [{ forma: invita, persona: null, ...decir(v, "invitacion", "Invitación", null, null) }] })
  return grupos
}

/** «duermen» solo dice ustedes o ellos con la persona al lado. */
const AMBIGUAS = new Set<Persona>(["3s", "2p", "3p"])
const TIEMPO_ES: Record<string, string> = { reciente: "pasado reciente", lejano: "pasado lejano", costumbre: "costumbre" }

function decir(v: VerboParaConjugar, grupo: string, nombreGrupo: string, p: Persona | null, persona: string | null): Pick<Conjugacion, "significado" | "traducida"> {
  const es = v.spanish ? traducir(v.spanish, grupo, v.claseVerbo as "ACCION" | "DESCRIPTIVO", p) : null
  if (!es) return { significado: [persona, nombreGrupo.toLocaleLowerCase("es").replace(/…$/, "")].filter(Boolean).join(" · ") }
  const notas = [p && AMBIGUAS.has(p) ? persona : null, TIEMPO_ES[grupo]].filter(Boolean)
  return { significado: notas.length ? `${es} (${notas.join(", ")})` : es, traducida: true }
}

/** Vocal propia larga + k: Piiy → Piiyaak, Yahy → Yaayiik. Solo si la raíz termina en consonante. */
function invitacion(raiz: string, v: VerboParaConjugar): string | null {
  const r = raiz.toLocaleLowerCase("es")
  if (v.claseVerbo !== "ACCION" || !v.vocalImperfectivo || /[aeiouãẽĩõũ']$/.test(r)) return null
  if (IRREGULARES[r] && r !== "yahy") return null
  const forma = propuestaMotor({ raiz: r, modo: "EXH", impf: v.vocalImperfectivo })
  return forma && !forma.includes("V") ? forma.charAt(0).toLocaleUpperCase("es") + forma.slice(1) : null
}

/** ¿Es la misma forma? (para no repetir una que ya está registrada) */
export const mismaForma = (a: string, b: string) => normalizaForma(a).toLocaleLowerCase("es") === normalizaForma(b).toLocaleLowerCase("es")
