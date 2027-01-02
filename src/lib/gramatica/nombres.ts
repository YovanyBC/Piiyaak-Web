/**
 * Sufijos de los nombres y de las palabras de lugar en Kwẽe Zi'j, según el
 * equipo (2-1-2027): -nxak «con» (Alkunxak, con perro), -t «en» (Yatt, Tasxt)
 * y -uh, -h «desde» (Yatuh, desde la casa; Jibah, desde el caballo). Solo se arma lo que esas reglas cubren.
 */
import { normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import type { Conjugacion } from "./conjugaciones"
import type { Pieza } from "./conjugador"

export type NombreParaSufijos = { forma: string; spanish: string; categoria: string | null; /** ¿Su tema es un lugar? */ esLugar?: boolean }

const VOCAL = /[aeiouãẽĩõũ]'?$/

/**
 * «Desde»: -uh tras consonante (Yatuh); tras vocal, la vocal queda aspirada: -h (Jibah, Paguh),
 * y al final de la oración también -hu (Jibahu, Kusehu). Si la palabra termina en h o saltillo, falta confirmarlo.
 */
const desde = (r: string): string[] => (/['h]$/.test(r) ? [] : VOCAL.test(r) ? ["h", "hu"] : ["uh"])

const mayus = (s: string) => s.charAt(0).toLocaleUpperCase("es") + s.slice(1)
/** «Perro, perra» → perro; «Abajo de» → abajo. */
const primera = (es: string) => es.split(/[,;(]/)[0]!.trim().toLocaleLowerCase("es").replace(/ (de|en)$/, "")

export function formasDeNombre(n: NombreParaSufijos): Conjugacion[] {
  const r = normalizaForma(n.forma.split(",")[0]!).toLocaleLowerCase("es")
  if (!r || /\s/.test(r)) return []
  const es = primera(n.spanish)
  const out: Conjugacion[] = []
  const pon = (piezas: Pieza[], significado: string, tambien: string[] = []) =>
    out.push({ forma: mayus(piezas.map((p) => p.texto).join("")), persona: null, significado, traducida: true, piezas, ...(tambien.length ? { tambien: tambien.map(mayus) } : {}) })
  const raiz = (texto: string): Pieza => ({ texto, clave: "raiz" })

  if (n.categoria === "sustantivo") {
    if (n.esLugar) {
      pon([raiz(r), { texto: "t", clave: "lugar" }], `en ${es}`)
    }
    const [d, otra] = desde(r)
    if (d) pon([raiz(r), { texto: d, clave: "desde" }], `desde ${es}`, otra ? [r + otra] : [])
    pon([raiz(r), { texto: "nxak", clave: "con" }], `con ${es}`)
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
