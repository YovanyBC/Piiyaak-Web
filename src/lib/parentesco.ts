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
  fuente: "mayoras"
  /** padres = padres, hijos y abuelos; tios = se nombran por la relación; hermanos = dependen del sexo de quien habla. */
  grupo: "padres" | "tios" | "hermanos"
  /** Nombre corto en español (para «mi tío · su tío»). */
  corto?: string
}

export const TERMINOS: Termino[] = [
  { id: "papa", relacion: "Papá", corto: "papá", mio: "Tata", suyo: "Ney", fuente: "mayoras", grupo: "padres" },
  { id: "mama", relacion: "Mamá", corto: "mamá", mio: "Mama", suyo: "Nnxih", fuente: "mayoras", grupo: "padres" },
  { id: "hijo", relacion: "Hijo", corto: "hijo", mio: "Zxi'k", suyo: null, fuente: "mayoras", grupo: "padres" },
  { id: "hija", relacion: "Hija", corto: "hija", mio: "Nxiis", suyo: null, fuente: "mayoras", grupo: "padres" },
  { id: "yerno", relacion: "Yerno (esposo de la hija)", corto: "yerno", mio: "Duh", suyo: null, fuente: "mayoras", grupo: "padres" },
  { id: "nuera", relacion: "Nuera (esposa del hijo)", corto: "nuera", mio: "Nkwẽwnxu", suyo: null, fuente: "mayoras", grupo: "padres" },
  { id: "mismo", grupo: "hermanos", corto: "hermano o hermana", relacion: "Hermano o hermana del mismo sexo", mio: "Yakthẽ'", suyo: "Dyaakh", fuente: "mayoras", nota: "Un hombre llama así a su hermano y una mujer, a su hermana." },
  { id: "hermana-h", grupo: "hermanos", corto: "hermana", relacion: "Hermana de un hombre", mio: "Pe'sx", suyo: "Npe'sx", fuente: "mayoras" },
  { id: "hermano-m", grupo: "hermanos", corto: "hermano", relacion: "Hermano de una mujer", mio: "Zxi'sx", suyo: "Ziiy", fuente: "mayoras" },
  { id: "cunado-h", grupo: "hermanos", corto: "cuñado", relacion: "Cuñado entre hombres (esposo de la hermana o hermano de la esposa)", mio: "Çu'm", suyo: "Zu'm", fuente: "mayoras" },
  { id: "cunada-m", grupo: "hermanos", corto: "cuñada", relacion: "Cuñada entre mujeres (esposa del hermano o hermana del esposo)", mio: "Çi'jnas", suyo: "Zi'jnas", fuente: "mayoras" },
  { id: "cunado-x", grupo: "hermanos", corto: "cuñado o cuñada", relacion: "Cuñado o cuñada de sexo contrario (esposa del hermano, si habla un hombre; hermano del esposo, si habla una mujer)", mio: "Su'w", suyo: "Nsu'w", fuente: "mayoras" },
  { id: "tio-p", grupo: "tios", corto: "tío", relacion: "Tío, hermano del papá", mio: "Nxũw", suyo: "Neenxũw", fuente: "mayoras" },
  { id: "tia-pe", grupo: "tios", corto: "tía", relacion: "Tía, esposa del hermano del papá", mio: "Penxũw", suyo: "Penxũw", fuente: "mayoras", nota: "No cambia." },
  { id: "tia-p", grupo: "tios", corto: "tía", relacion: "Tía, hermana del papá", mio: "Peeçuhç", suyo: "Npeeçuhç", fuente: "mayoras" },
  { id: "tio-pe", grupo: "tios", corto: "tío", relacion: "Tío, esposo de la hermana del papá", mio: "Kahka", suyo: "Gaak", fuente: "mayoras" },
  { id: "abuelo", grupo: "padres", corto: "abuelo", relacion: "Abuelo", mio: "Taaluul", suyo: "Neesx", fuente: "mayoras" },
  { id: "abuela", grupo: "padres", corto: "abuela", relacion: "Abuela", mio: "Luula", suyo: "Nezx", fuente: "mayoras" },
  { id: "bisabuelo", grupo: "padres", corto: "bisabuelo", relacion: "Bisabuelo", mio: "Isxi", suyo: null, fuente: "mayoras" },
  { id: "bisabuela", grupo: "padres", corto: "bisabuela", relacion: "Bisabuela", mio: null, suyo: "Neepezx", fuente: "mayoras" },
  { id: "nieto", grupo: "padres", corto: "nieto", relacion: "Nieto", mio: "Zuun", suyo: null, fuente: "mayoras" },
  { id: "bisnieto", grupo: "padres", corto: "bisnieto", relacion: "Bisnieto", mio: "Jwetezuun", suyo: null, fuente: "mayoras" },
]

export const FUENTES_PARENTESCO = {
  mayoras: "Asened Chaca y Dolores Capaz",
} as const

/** Parientes que se pueden elegir; cada uno dice qué término usa según quién habla. */
export const PARIENTES: { id: string; nombre: string; termino: Partial<Record<Sexo, string>>; falta?: string }[] = [
  { id: "papa", nombre: "Papá", termino: { hombre: "papa", mujer: "papa" } },
  { id: "mama", nombre: "Mamá", termino: { hombre: "mama", mujer: "mama" } },
  { id: "hijo", nombre: "Hijo", termino: { hombre: "hijo", mujer: "hijo" } },
  { id: "hija", nombre: "Hija", termino: { hombre: "hija", mujer: "hija" } },
  { id: "yerno", nombre: "Yerno (esposo de la hija)", termino: { hombre: "yerno", mujer: "yerno" } },
  { id: "nuera", nombre: "Nuera (esposa del hijo)", termino: { hombre: "nuera", mujer: "nuera" } },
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

/** Los dos juntos (pares de parientes). */
export const PARES: { id: string; relacion: string; palabra: string; nota?: string }[] = [
  { id: "pxyaakh", relacion: "Dos hermanos o dos hermanas", palabra: "Pxyaakh", nota: "«Son hermanos»: Pxyaakhta'." },
  { id: "pziiy", relacion: "Una hermana y un hermano", palabra: "Pziiy" },
  { id: "ptaam", relacion: "Los esposos", palabra: "Ptaam" },
  { id: "pzxik", relacion: "El padre o la madre y el hijo", palabra: "Pzxi'k" },
  { id: "pnxiis", relacion: "El padre o la madre y la hija", palabra: "Pnxiis" },
]

/** Yo y él / ella. */
export const PRONOMBRES = { yoHombre: "Anx", yoMujer: "U'w", el: "Txã'" } as const

/** ¿La forma es una palabra de familia de esta lista? (para el enlace «Practicar en el juego»). */
export function esPalabraDeFamilia(forma: string | null | undefined): boolean {
  if (!forma) return false
  const f = forma.normalize("NFC").toLocaleLowerCase("es")
  return [...TERMINOS.flatMap((t) => [t.mio, t.suyo]), ...PARES.map((p) => p.palabra)].some((x) => x?.normalize("NFC").toLocaleLowerCase("es") === f)
}
