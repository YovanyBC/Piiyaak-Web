import type { PrismaClient } from "@prisma/client"

/** «c-334», «C-00334» o «334» → «C-00334». Null si no parece un código. */
export function normalizaCodigo(texto: string): string | null {
  const m = /^(?:C-?)?0*(\d{1,5})$/i.exec(texto.trim())
  return m && Number(m[1]) > 0 ? `C-${m[1].padStart(5, "0")}` : null
}

/** «Unida con «Vaca · Klaa».» (lo escribe unirFichas al archivar el origen). */
export function destinoDeUnion(nota: string | null): { spanish: string; nasaYuwe: string } | null {
  const todas = [...(nota ?? "").matchAll(/Unida con «(.+?) · (.+?)»/g)]
  const m = todas.at(-1)
  return m ? { spanish: m[1], nasaYuwe: m[2] } : null
}

/**
 * Palabra publicada a la que lleva un código. Un código impreso no puede
 * cambiar: si la ficha se unió con otra, se sigue hasta la que quedó.
 */
export async function palabraDeCodigo(db: PrismaClient, texto: string): Promise<string | null> {
  const codigo = normalizaCodigo(texto)
  if (!codigo) return null
  const ficha = await db.ficha.findUnique({ where: { codigo }, select: { id: true } })
  let id = ficha?.id ?? null
  for (let i = 0; id && i < 5; i++) {
    const w: { status: string; culturalContext: string | null } | null = await db.dictionaryWord.findUnique({
      where: { id },
      select: { status: true, culturalContext: true },
    })
    if (!w) return null
    if (w.status === "PUBLISHED") return id
    const d = destinoDeUnion(w.culturalContext)
    if (!d) return null
    id = (await db.dictionaryWord.findFirst({ where: { ...d, id: { not: id } }, select: { id: true } }))?.id ?? null
  }
  return null
}
