/**
 * Parentesco en Kwẽe Zi'j (PIIYAAK, 29-12-2026). Pendiente de revisión con más
 * mayores. La forma para «su / de ustedes» no se calcula: se usa la guardada.
 * Si no hay dato, se dice que falta (nunca se inventa).
 */
export type Sexo = "hombre" | "mujer"
export type Dueno = "mio" | "suyo" // mio = mi, nuestro, tu · suyo = su (de él, ella, ellos), de ustedes

export type Termino = {
  id: string
  relacion: string
  mio: string | null
  suyo: string | null
  nota?: string
  fuente: "equipo" | "mayoras"
}

export const TERMINOS: Termino[] = [
  { id: "mismo", relacion: "Hermano o hermana del mismo sexo", mio: "Yakthẽ'", suyo: "Dyaakh", fuente: "equipo", nota: "Un hombre llama así a su hermano y una mujer, a su hermana." },
  { id: "hermana-h", relacion: "Hermana de un hombre", mio: "Pe'sx", suyo: "Npe'sx (o Nbe'sx)", fuente: "equipo" },
  { id: "hermano-m", relacion: "Hermano de una mujer", mio: "Zxi'sx", suyo: "Ziiy", fuente: "equipo" },
  { id: "cunado-h", relacion: "Cuñado entre hombres (esposo de la hermana o hermano de la esposa)", mio: "Çu'm", suyo: "Zu'm", fuente: "equipo" },
  { id: "cunada-m", relacion: "Cuñada entre mujeres (esposa del hermano o hermana del esposo)", mio: "Çi'jnas", suyo: "Zi'jnas", fuente: "equipo" },
  { id: "cunado-x", relacion: "Cuñado o cuñada de sexo contrario (esposa del hermano, si habla un hombre; hermano del esposo, si habla una mujer)", mio: "Su'w", suyo: "Nsu'w", fuente: "equipo" },
  { id: "tio-p", relacion: "Tío, hermano del papá", mio: "Nxũw", suyo: "Neenxũw", fuente: "mayoras" },
  { id: "tia-pe", relacion: "Tía, esposa del hermano del papá", mio: "Penxũw", suyo: "Penxũw", fuente: "mayoras", nota: "No cambia." },
  { id: "tia-p", relacion: "Tía, hermana del papá", mio: "Peeçuhç", suyo: "Npeeçuhç", fuente: "mayoras" },
  { id: "tio-pe", relacion: "Tío, esposo de la hermana del papá", mio: "Kahka", suyo: "Gaak", fuente: "mayoras" },
  { id: "abuelo", relacion: "Abuelo", mio: "Taaluul", suyo: "Neesx", fuente: "mayoras" },
  { id: "abuela", relacion: "Abuela", mio: "Luula", suyo: "Nezx", fuente: "mayoras" },
  { id: "bisabuelo", relacion: "Bisabuelo", mio: "Isxi", suyo: null, fuente: "mayoras" },
  { id: "bisabuela", relacion: "Bisabuela", mio: null, suyo: "Neepezx", fuente: "mayoras" },
  { id: "nieto", relacion: "Nieto", mio: "Zuun", suyo: null, fuente: "mayoras" },
  { id: "bisnieto", relacion: "Bisnieto", mio: "Jwetezuun", suyo: null, fuente: "mayoras" },
]

export const FUENTES_PARENTESCO = {
  equipo: "Equipo PIIYAAK",
  mayoras: "Asened Chaca y Dolores Capaz",
} as const

/** Parientes que se pueden elegir; cada uno dice qué término usa según quién habla. */
export const PARIENTES: { id: string; nombre: string; termino: Partial<Record<Sexo, string>>; falta?: string }[] = [
  { id: "hermano", nombre: "Hermano", termino: { hombre: "mismo", mujer: "hermano-m" } },
  { id: "hermana", nombre: "Hermana", termino: { hombre: "hermana-h", mujer: "mismo" } },
  { id: "esposo-hermana", nombre: "Esposo de la hermana", termino: { hombre: "cunado-h" }, falta: "Aún no hay dato de cómo lo llama una mujer." },
  { id: "hermano-esposa", nombre: "Hermano de la esposa", termino: { hombre: "cunado-h" } },
  { id: "esposa-hermano", nombre: "Esposa del hermano", termino: { hombre: "cunado-x", mujer: "cunada-m" } },
  { id: "hermana-esposo", nombre: "Hermana del esposo", termino: { mujer: "cunada-m" } },
  { id: "hermano-esposo", nombre: "Hermano del esposo", termino: { mujer: "cunado-x" } },
  { id: "hermana-esposa", nombre: "Hermana de la esposa", termino: {}, falta: "Aún no hay dato." },
  { id: "tio-p", nombre: "Tío, hermano del papá", termino: { hombre: "tio-p", mujer: "tio-p" } },
  { id: "tia-pe", nombre: "Tía, esposa del hermano del papá", termino: { hombre: "tia-pe", mujer: "tia-pe" } },
  { id: "tia-p", nombre: "Tía, hermana del papá", termino: { hombre: "tia-p", mujer: "tia-p" } },
  { id: "tio-pe", nombre: "Tío, esposo de la hermana del papá", termino: { hombre: "tio-pe", mujer: "tio-pe" } },
  { id: "tios-m", nombre: "Tíos por parte de la mamá", termino: {}, falta: "Aún no hay datos de los tíos por parte de la mamá: no se usan las palabras de los tíos paternos sin confirmarlo." },
  { id: "abuelo", nombre: "Abuelo", termino: { hombre: "abuelo", mujer: "abuelo" } },
  { id: "abuela", nombre: "Abuela", termino: { hombre: "abuela", mujer: "abuela" } },
  { id: "bisabuelo", nombre: "Bisabuelo", termino: { hombre: "bisabuelo", mujer: "bisabuelo" } },
  { id: "bisabuela", nombre: "Bisabuela", termino: { hombre: "bisabuela", mujer: "bisabuela" } },
  { id: "nieto", nombre: "Nieto", termino: { hombre: "nieto", mujer: "nieto" } },
  { id: "bisnieto", nombre: "Bisnieto", termino: { hombre: "bisnieto", mujer: "bisnieto" } },
]

export type Respuesta = { palabra: string | null; termino: Termino | null; aviso: string | null }

/** La palabra para un pariente, según quién habla y de quién es. Nunca inventa la forma. */
export function elegirPalabra(sexo: Sexo, parienteId: string, dueno: Dueno): Respuesta {
  const p = PARIENTES.find((x) => x.id === parienteId)
  if (!p) return { palabra: null, termino: null, aviso: "Elige un pariente." }
  const tid = p.termino[sexo]
  if (!tid) return { palabra: null, termino: null, aviso: p.falta ?? `Aún no hay dato de cómo lo dice ${sexo === "hombre" ? "un hombre" : "una mujer"}.` }
  const t = TERMINOS.find((x) => x.id === tid) ?? null
  const palabra = t ? (dueno === "mio" ? t.mio : t.suyo) : null
  return {
    palabra,
    termino: t,
    aviso: palabra ? null : `Aún no tenemos la forma para «${dueno === "mio" ? "mi, nuestro, tu" : "su, de ustedes"}».`,
  }
}
