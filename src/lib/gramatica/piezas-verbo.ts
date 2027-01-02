/**
 * Qué es cada pieza de un verbo conjugado y con qué sufijo o prefijo del
 * catálogo (Morfema) se enlaza. Así ninguna parte de la palabra queda sin
 * explicación: si el catálogo no la tiene, el panel la muestra como pendiente.
 */
import { normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import { PERSONAS_VERBO, type ClavePieza, type Pieza } from "./conjugador"
import type { PerfilVerbal } from "./perfiles"

type Info = { nombre: string; grupo: string; rasgos: string[] }
export const INFO_PIEZA: Record<Exclude<ClavePieza, "raiz" | "vocal" | "persona">, Info> = {
  saltillo: { nombre: "lo hace, en curso", grupo: "tiempo", rasgos: ["PRES"] },
  seEsta: { nombre: "en proceso (…-ando)", grupo: "fase", rasgos: ["PROC", "INT"] },
  pasado: { nombre: "antes (ayer o hace tiempo)", grupo: "tiempo", rasgos: ["PAS", "D2"] },
  reciente: { nombre: "hace poco (desde anoche)", grupo: "tiempo", rasgos: ["REC", "D1"] },
  negacion: { nombre: "no", grupo: "negacion", rasgos: ["NEG"] },
  quiere: { nombre: "quiere", grupo: "voluntad", rasgos: ["VOL"] },
  futuro: { nombre: "futuro", grupo: "tiempo", rasgos: ["FUT"] },
  invitacion: { nombre: "invitación: vamos a…", grupo: "modo", rasgos: ["EXH"] },
  prohibitivo: { nombre: "no lo hagas", grupo: "modo", rasgos: ["PROH"] },
  orden: { nombre: "orden", grupo: "modo", rasgos: ["IMP"] },
  ordenPlural: { nombre: "ustedes (en las órdenes)", grupo: "modo", rasgos: ["IMP-PL"] },
  aVerbo: { nombre: "a hacerlo", grupo: "derivacion-verbo", rasgos: ["FIN"] },
  gerundio: { nombre: "haciéndolo (…-ando)", grupo: "fase", rasgos: ["GER"] },
  pregunta: { nombre: "pregunta", grupo: "modo", rasgos: ["PREG"] },
  con: { nombre: "con", grupo: "caso", rasgos: ["SOC"] },
  lugar: { nombre: "en (lugar)", grupo: "caso", rasgos: ["INE"] },
  desde: { nombre: "desde", grupo: "caso", rasgos: ["ELA"] },
  agente: { nombre: "el que lo hace", grupo: "derivacion-nombre", rasgos: ["NOM"] },
}

/** Identifica una pieza (misma terminación, mismo papel). */
export const clavePieza = (x: Pick<Pieza, "clave" | "persona" | "texto">) => `${x.clave}|${x.persona ?? ""}|${x.texto}`

const PERSONA = Object.fromEntries(PERSONAS_VERBO) as Record<string, string>

export function nombrePieza(x: Pick<Pieza, "clave" | "persona">): string {
  if (x.clave === "raiz") return "raíz"
  if (x.clave === "vocal") return "vocal propia del verbo"
  if (x.clave === "persona") return PERSONA[x.persona ?? ""] ?? "persona"
  const n = INFO_PIEZA[x.clave].nombre
  return x.persona ? `${n} + ${PERSONA[x.persona]}` : n
}

export type MorfemaBreve = { id: string; forma: string; formaCorta: string | null; grupo: string; rasgo: string; territorioId: string | null; fichaId: string | null }

const norm = (s: string) => normalizaForma(s).toLocaleLowerCase("es")
/** «uuk / iik / aak», «ku / k»: cualquiera de las formas; sin saltillo final también vale. */
const escribe = (m: MorfemaBreve, t: string) =>
  [m.forma, m.formaCorta ?? ""].flatMap((f) => f.split(" / ")).some((f) => f && (norm(f) === t || norm(f).replace(/'$/, "") === t.replace(/'$/, "")))

/** Los de los nombres cambian mucho de un territorio a otro (con: nxak, yakh): solo se enlazan si se escriben igual. */
const DE_NOMBRE = new Set<ClavePieza>(["con", "lugar", "desde"])

/** El morfema del catálogo que corresponde a una pieza, o null. Nunca enlaza con el de otro territorio. */
export function morfemaDe(x: Pick<Pieza, "clave" | "persona" | "texto">, morfemas: MorfemaBreve[], territorioId: string): MorfemaBreve | null {
  if (x.clave === "raiz" || x.clave === "vocal") return null
  const t = norm(x.texto)
  const aqui = morfemas.filter((m) => !m.territorioId || m.territorioId === territorioId)
  const propio = (m: MorfemaBreve) => (m.territorioId === territorioId ? 0 : 1)
  const dePersona = aqui.filter((m) => m.grupo === "persona" && m.rasgo.startsWith((x.persona ?? "").toUpperCase()) && !/\.(SUS|INTE)$/.test(m.rasgo))
  const exactas = dePersona.filter((m) => escribe(m, t))
  const c =
    x.clave === "persona"
      ? exactas.length
        ? exactas
        : // -w y -i'w son la misma pieza de este territorio.
          dePersona.filter((m) => m.territorioId === territorioId && t && norm(m.forma).endsWith(t))
      : aqui.filter((m) => m.grupo === INFO_PIEZA[x.clave as keyof typeof INFO_PIEZA].grupo && INFO_PIEZA[x.clave as keyof typeof INFO_PIEZA].rasgos.includes(m.rasgo) && (!DE_NOMBRE.has(x.clave) || escribe(m, t)))
  return c.sort((a, b) => propio(a) - propio(b) || Number(escribe(b, t)) - Number(escribe(a, t)))[0] ?? null
}

/** Las terminaciones de un perfil, una por una, para ver en el panel cuáles ya tienen explicación, ficha y audio. */
export function piezasDelPerfil(p: PerfilVerbal): Pieza[] {
  const out: Pieza[] = PERSONAS_VERBO.map(([k], i) => ({ texto: p.personas[i]!, clave: "persona", persona: k }))
  out.push({ texto: p.opcion2.tu, clave: "persona", persona: "2s" }, { texto: p.opcion2.ustedes, clave: "persona", persona: "2p" })
  out.push({ texto: p.descriptivo.el, clave: "persona", persona: "3s" }, { texto: p.descriptivo.ellos, clave: "persona", persona: "3p" })
  const sin = (t: string, i: number) => {
    const f = [p.opcion2.tu, p.opcion2.ustedes, p.personas[i]!].find((x) => x && t.endsWith(x) && t.length > x.length)
    return f ? t.slice(0, -f.length) : t
  }
  const claves: [string, ClavePieza][] = [
    [p.saltillo, "saltillo"],
    [p.seEsta, "seEsta"],
    [sin(p.pasado[0], 0), "pasado"],
    [p.reciente, "reciente"],
    [sin(p.negacion[0], 0), "negacion"],
    [sin(p.quiere[0], 0), "quiere"],
    [p.futuro[0], "futuro"],
    [p.invitacion, "invitacion"],
    [p.prohibitivo, "prohibitivo"],
    [p.orden, "orden"],
    [p.ordenPlural, "ordenPlural"],
    [p.aVerbo, "aVerbo"],
    [p.gerundio, "gerundio"],
    [p.pregunta[1].replace(/'?g$/, ""), "pregunta"],
    [p.agente, "agente"],
  ]
  claves.push(["nxak", "con"], ["t", "lugar"], ["uh", "desde"])
  out.push(...claves.map(([texto, clave]) => ({ texto, clave })))
  const vistas = new Set<string>()
  return out.filter((x) => {
    const k = `${x.clave}|${x.persona ?? ""}|${x.texto}`
    return x.texto && !vistas.has(k) && vistas.add(k)
  })
}
