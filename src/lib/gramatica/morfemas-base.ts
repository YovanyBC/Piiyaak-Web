/**
 * Catálogo inicial de sufijos y prefijos, tomado de las tablas del motor de
 * gramática (estructura general + lo propio de Kwẽe Zi'j según el equipo).
 * Se carga una vez en la tabla Morfema; después se corrige desde el panel.
 */
import { CASOS, DERIV_NOMBRE, DERIV_VERBO, DISTANCIAS, FASES, MODOPERSONAL, MODOS, PERSONAS, VOLICION } from "./motor"

export type MorfemaBase = {
  forma: string
  formaCorta: string | null
  tipo: "sufijo" | "prefijo" | "circunfijo"
  grupo: string
  rasgo: string
  significado: string
  territorioId: string | null
  ejemplo: string | null
  orden: number
}

export const GRUPOS: { id: string; nombre: string; explicacion: string }[] = [
  { id: "persona", nombre: "Persona y certeza", explicacion: "Van al final del verbo: dicen quién lo hace y si se afirma, se supone o se pregunta." },
  { id: "tiempo", nombre: "Tiempo pasado", explicacion: "Dicen hace cuánto pasó algo." },
  { id: "fase", nombre: "Fase de la acción", explicacion: "Dicen si la acción está en curso, terminó, va a empezar…" },
  { id: "voluntad", nombre: "Querer", explicacion: "Agregan el deseo de hacer algo." },
  { id: "negacion", nombre: "Negación", explicacion: "Para decir que no." },
  { id: "modo", nombre: "Órdenes e invitaciones", explicacion: "Imperativo, prohibición e invitación." },
  { id: "derivacion-verbo", nombre: "Cambian el sentido del verbo", explicacion: "Hacer que alguien lo haga, a sí mismo, mutuamente." },
  { id: "derivacion-nombre", nombre: "Con nombres", explicacion: "Pequeño, varios, también, parecido, solo." },
  { id: "caso", nombre: "Lugar, compañía y relación", explicacion: "Dicen dónde, con quién, para quién o hacia dónde." },
]

const pares = (x: string[]) => ({ forma: x[0]!, formaCorta: x[1] ?? null })

export function construirMorfemasBase(): MorfemaBase[] {
  const out: MorfemaBase[] = []
  let orden = 0
  const add = (m: Omit<MorfemaBase, "orden" | "territorioId" | "ejemplo" | "tipo"> & Partial<MorfemaBase>) =>
    out.push({ tipo: "sufijo", territorioId: null, ejemplo: null, ...m, orden: orden++ })

  // Persona y modo (estructura general).
  const MP = MODOPERSONAL as Record<string, Record<string, string[] | Record<string, string[]>>>
  for (const [p, porModo] of Object.entries(MP)) {
    const persona = (PERSONAS as Record<string, string>)[p] ?? p
    const ramas: [string, Record<string, string[]>][] =
      "PD" in porModo
        ? [
            ["PD", porModo.PD as Record<string, string[]>],
            ["PE", porModo.PE as Record<string, string[]>],
          ]
        : [["", porModo as Record<string, string[]>]]
    for (const [tipo, modos] of ramas) {
      for (const [md, formas] of Object.entries(modos)) {
        const extra = tipo === "PD" ? " (acción)" : tipo === "PE" ? " (estado)" : ""
        add({
          ...pares(formas),
          grupo: "persona",
          rasgo: `${p.toUpperCase()}${tipo ? "." + tipo : ""}.${md}`,
          significado: `${persona}${extra}: ${(MODOS as Record<string, string>)[md] ?? md}`,
        })
      }
    }
  }
  for (const [k, d] of Object.entries(DISTANCIAS as Record<string, { f: string; es: string }>))
    add({ forma: d.f, formaCorta: null, grupo: "tiempo", rasgo: k, significado: d.es })
  for (const [k, d] of Object.entries(FASES as Record<string, { f: string; es: string }>))
    add({ forma: d.f, formaCorta: null, grupo: "fase", rasgo: k, significado: d.es })
  for (const [k, d] of Object.entries(VOLICION as Record<string, { f: string; es: string }>))
    add({ forma: d.f, formaCorta: null, grupo: "voluntad", rasgo: k, significado: d.es })
  for (const [k, d] of Object.entries(DERIV_VERBO as Record<string, { f: string; es: string }>))
    add({ forma: d.f, formaCorta: null, grupo: "derivacion-verbo", rasgo: k, significado: d.es })
  for (const [k, d] of Object.entries(DERIV_NOMBRE as Record<string, { f: string; es: string }>))
    add({ forma: d.f, formaCorta: null, grupo: "derivacion-nombre", rasgo: k, significado: d.es })
  for (const [k, d] of Object.entries(CASOS as Record<string, { f: string; corto?: string; es: string }>))
    add({ forma: d.f, formaCorta: d.corto ?? null, grupo: "caso", rasgo: k, significado: d.es })

  // Lo propio de Kwẽe Zi'j (propuesta del equipo PIIYAAK, por confirmar).
  const W = "wila"
  add({ forma: "ku'", formaCorta: "k", grupo: "tiempo", rasgo: "PAS", significado: "pasado (ayer)", territorioId: W, ejemplo: "Wẽeku'th, Dehku'th" })
  add({ forma: "mee", formaCorta: "me", grupo: "negacion", rasgo: "NEG", significado: "no (en todas las personas; con él/ella: -me')", territorioId: W, ejemplo: "Dehmeeth, Wẽeme'" })
  add({ forma: "nu", formaCorta: null, grupo: "modo", rasgo: "PROH", significado: "prohibición: que no …", territorioId: W, ejemplo: "Piiynu, Sxikanu" })
  add({ forma: "m", formaCorta: null, tipo: "prefijo", grupo: "modo", rasgo: "IMP", significado: "orden; ante p, t, tx, ç, k se funde: b, d, dx, z, g", territorioId: W, ejemplo: "Maph, Ba'j, Dxiit" })
  add({ forma: "uuk / iik / aak", formaCorta: null, grupo: "modo", rasgo: "EXH", significado: "invitación: vamos a … (vocal del imperfectivo larga + k)", territorioId: W, ejemplo: "Yaayiik, Ji'puuk" })
  add({ forma: "k- … 'j", formaCorta: null, tipo: "circunfijo", grupo: "derivacion-verbo", rasgo: "FACT", significado: "hacer que … (con la raíz larga)", territorioId: W, ejemplo: "Kpiiya'j, Kfxi'ze'j" })
  add({ forma: "nas", formaCorta: null, grupo: "derivacion-nombre", rasgo: "NOM", significado: "el que … (convierte el verbo en nombre)", territorioId: W, ejemplo: "Piiynas, Kpiiya'jnas" })
  add({ forma: "je … 'n", formaCorta: null, tipo: "circunfijo", grupo: "tiempo", rasgo: "FUT", significado: "futuro", territorioId: W, ejemplo: "Wẽje'n" })
  add({ forma: "t", formaCorta: null, grupo: "caso", rasgo: "INE", significado: "en (lugar)", territorioId: W, ejemplo: "Yatt, Ayt, Tasxt" })
  add({ forma: "sa'", formaCorta: null, grupo: "caso", rasgo: "OBJ", significado: "objeto (a …)", territorioId: W, ejemplo: "Kuvxsa'" })
  add({ forma: "p", formaCorta: null, grupo: "derivacion-nombre", rasgo: "ADI", significado: "también", territorioId: W, ejemplo: "Teep" })
  add({ forma: "yu'", formaCorta: null, grupo: "fase", rasgo: "CONT", significado: "en curso en el pasado (estaba, tenía)", territorioId: W, ejemplo: "U'pku'thyu', Wẽeku'thyu'" })
  return out
}
