/**
 * Leer los verbos y las terminaciones de cada territorio (solo lectura). Cómo
 * se conjuga cada escritura está en su `rasgos.verbo`; las terminaciones, en
 * PerfilVerbal. Para guardar o importar: verbos-territorio.ts.
 */
import type { PrismaClient } from "@prisma/client"
import { normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import { TIEMPOS_VERBO, type DatosVerbo, type TiempoVerbo } from "./conjugador"
import { leerCambios, resolverPerfil, type PerfilGuardado, type PerfilResuelto } from "./perfiles"

export class ErrorVerbo extends Error {
  constructor(
    message: string,
    public status = 400
  ) {
    super(message)
  }
}

const TIEMPOS = new Set(Object.keys(TIEMPOS_VERBO))

/** Perfiles guardados; si la tabla aún no existe, valen los de fábrica. */
export async function perfilesGuardados(db: PrismaClient): Promise<Record<string, PerfilGuardado>> {
  try {
    const filas = await db.perfilVerbal.findMany()
    return Object.fromEntries(filas.map((f) => [f.territorioId, { estado: f.estado, heredaDe: f.heredaDe, cambios: leerCambios(f.cambios) }]))
  } catch {
    return {}
  }
}

export async function perfilDe(db: PrismaClient, territorioId: string): Promise<PerfilResuelto | null> {
  return resolverPerfil(territorioId, await perfilesGuardados(db))
}

export const corto = (v: unknown, max: number) => (typeof v === "string" ? normalizaForma(v).slice(0, max) : "")

/** Lo que llega del panel, de la hoja o de la base: solo campos conocidos. Null si no es un verbo. */
export function leerDatosVerbo(x: unknown): DatosVerbo | null {
  if (!x || typeof x !== "object") return null
  const e = x as Record<string, unknown>
  const clase = typeof e.clase === "string" ? e.clase.trim().toUpperCase() : ""
  if (clase !== "ACCION" && clase !== "DESCRIPTIVO") return null
  const out: DatosVerbo = { clase }
  for (const k of ["vocal", "otraVocal"] as const) {
    const vocal = corto(e[k], 4).toLocaleLowerCase("es")
    if (!vocal) continue
    if (!/^[jw]?[aeiouãẽĩõũ]{1,2}$/.test(vocal)) throw new ErrorVerbo(`«${vocal}» no parece una vocal propia (a, e, i, u, wẽ, we…).`)
    out[k] = vocal
  }
  const tema = corto(e.tema, 60)
  if (tema) out.tema = tema.toLocaleLowerCase("es")
  const raiz = corto(e.raiz, 60)
  if (raiz) out.raiz = raiz
  const otra = corto(e.otraRaiz, 60)
  if (otra) out.otraRaiz = otra
  if (Array.isArray(e.sinVocal)) {
    const s = e.sinVocal.filter((t): t is TiempoVerbo => typeof t === "string" && TIEMPOS.has(t))
    if (s.length) out.sinVocal = s
  }
  if (e.excepciones && typeof e.excepciones === "object" && !Array.isArray(e.excepciones)) {
    const ex: Record<string, string> = {}
    for (const [k, v] of Object.entries(e.excepciones).slice(0, 80)) {
      if (!/^[a-z]+(\.[123][sp])?$/.test(k) || !TIEMPOS.has(k.split(".")[0]!)) throw new ErrorVerbo(`«${k}» no es un tiempo conocido.`)
      ex[k] = corto(v, 120)
    }
    if (Object.keys(ex).length) out.excepciones = ex
  }
  return out
}

/** Nunca falla: unos datos dañados en la base no tumban la ficha. */
export function verboDeRasgos(rasgos: unknown): DatosVerbo | null {
  try {
    return leerDatosVerbo((rasgos as { verbo?: unknown } | null)?.verbo)
  } catch {
    return null
  }
}
