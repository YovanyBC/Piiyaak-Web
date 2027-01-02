/**
 * Sufijos de los nombres y de las palabras de lugar en Kwẽe Zi'j, según el
 * equipo (2-1-2027): -nxak «con» (Alkunxak, con perro), -t «en» (Yatt, Tasxt)
 * y -uh «desde» (Tasxuh, desde abajo). Solo se arma lo que esas reglas cubren.
 */
import { normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import type { Conjugacion } from "./conjugaciones"
import type { Pieza } from "./conjugador"

export type NombreParaSufijos = { forma: string; spanish: string; categoria: string | null; /** ¿Su tema es un lugar? */ esLugar?: boolean }

/** Dichas por el equipo: la unión no sale de la regla. */
const CON_DICHAS: Record<string, string> = { jiba: "jinanxak" }
const VOCAL = /[aeiouãẽĩõũ]'?$/

const mayus = (s: string) => s.charAt(0).toLocaleUpperCase("es") + s.slice(1)
/** «Perro, perra» → perro; «Abajo de» → abajo. */
const primera = (es: string) => es.split(/[,;(]/)[0]!.trim().toLocaleLowerCase("es").replace(/ (de|en)$/, "")

export function formasDeNombre(n: NombreParaSufijos): Conjugacion[] {
  const r = normalizaForma(n.forma.split(",")[0]!).toLocaleLowerCase("es")
  if (!r || /\s/.test(r)) return []
  const es = primera(n.spanish)
  const out: Conjugacion[] = []
  const pon = (piezas: Pieza[], significado: string, dicha?: string) =>
    out.push({ forma: mayus(dicha ?? piezas.map((p) => p.texto).join("")), persona: null, significado, traducida: true, ...(dicha ? {} : { piezas }) })
  const raiz = (texto: string): Pieza => ({ texto, clave: "raiz" })

  if (n.categoria === "sustantivo") {
    if (n.esLugar) {
      pon([raiz(r), { texto: "t", clave: "lugar" }], `en ${es}`)
      if (!VOCAL.test(r)) pon([raiz(r), { texto: "uh", clave: "desde" }], `desde ${es}`)
    }
    pon([raiz(r), { texto: "nxak", clave: "con" }], `con ${es}`, CON_DICHAS[r])
  } else if (n.categoria === "adverbio" && /[^aeiouãẽĩõũy]t$/.test(r)) {
    // Tasxt = tasx + t; con -uh, desde allá: Tasxuh.
    const base = r.slice(0, -1)
    pon([raiz(base), { texto: "uh", clave: "desde" }], `desde ${es}`)
  }
  return out
}

/** La palabra misma, partida, si ya trae el sufijo de lugar (Tasxt = tasx + t; Tasxuh = tasx + uh). */
export function partirLugar(n: Pick<NombreParaSufijos, "forma" | "categoria">): Pieza[] | null {
  if (n.categoria !== "adverbio") return null
  const r = normalizaForma(n.forma).toLocaleLowerCase("es")
  const m = /^(\S*[^aeiouãẽĩõũ\sy])(t|uh)$/.exec(r)
  return m ? [{ texto: m[1]!, clave: "raiz" }, { texto: m[2]!, clave: m[2] === "t" ? "lugar" : "desde" }] : null
}
