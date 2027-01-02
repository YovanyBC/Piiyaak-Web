/**
 * Lo que cada participante responde sobre una ficha en un encuentro, sin base
 * de datos: qué se guarda y en qué estado queda la ficha para el equipo.
 */
import { normalizaForma } from "@/lib/nasa-yuwe/normaliza"

export type Voto = "BIEN" | "CAMBIAR"
export type Aporte = {
  dibujo: Voto | null
  nasa: Voto | null
  espanol: Voto | null
  formaSugerida: string | null
  espanolSugerido: string | null
  comentarioDibujo: string | null
  comentarioNasa: string | null
  comentarioEspanol: string | null
  contexto: string | null
  omitida: boolean
}
export type EstadoFicha = "SIN_REVISAR" | "CON_COMENTARIOS" | "ACEPTADA"

const voto = (v: unknown): Voto | null => (v === "BIEN" || v === "CAMBIAR" ? v : null)
const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) || null : null)

/** Limpia lo que llega del celular. Omitir borra lo demás: se omite o se revisa. */
export function leerAporte(x: unknown): Aporte {
  const b = (x && typeof x === "object" ? x : {}) as Record<string, unknown>
  const omitida = b.omitida === true
  const t = (k: string, max: number) => (omitida ? null : texto(b[k], max))
  const v = (k: string) => (omitida ? null : voto(b[k]))
  const nasa = v("nasa")
  const espanol = v("espanol")
  return {
    dibujo: v("dibujo"),
    nasa,
    espanol,
    formaSugerida: nasa === "CAMBIAR" ? normalizaForma(t("formaSugerida", 191) ?? "") || null : null,
    espanolSugerido: espanol === "CAMBIAR" ? t("espanolSugerido", 191) : null,
    comentarioDibujo: t("comentarioDibujo", 2000),
    comentarioNasa: t("comentarioNasa", 2000),
    comentarioEspanol: t("comentarioEspanol", 2000),
    contexto: t("contexto", 4000),
    omitida,
  }
}

export const aporteVacio = (a: Aporte) =>
  !a.omitida && !a.dibujo && !a.nasa && !a.espanol && !a.comentarioDibujo && !a.comentarioNasa && !a.comentarioEspanol && !a.contexto

/**
 * ACEPTADA: alguien la revisó completa y nadie pidió cambios ni dejó
 * comentarios. El contexto (lo que se sabe de la palabra) no la detiene.
 */
export function estadoDeFicha(aportes: Aporte[], conDibujo: boolean): EstadoFicha {
  const a = aportes.filter((x) => !x.omitida)
  const pendiente = a.some(
    (x) => [x.dibujo, x.nasa, x.espanol].includes("CAMBIAR") || x.comentarioDibujo || x.comentarioNasa || x.comentarioEspanol
  )
  if (pendiente) return "CON_COMENTARIOS"
  const bien = (k: "dibujo" | "nasa" | "espanol") => a.some((x) => x[k] === "BIEN")
  return bien("nasa") && bien("espanol") && (!conDibujo || bien("dibujo")) ? "ACEPTADA" : "SIN_REVISAR"
}

export const cuenta = (aportes: Aporte[], k: "dibujo" | "nasa" | "espanol") => ({
  bien: aportes.filter((x) => x[k] === "BIEN").length,
  cambiar: aportes.filter((x) => x[k] === "CAMBIAR").length,
})
