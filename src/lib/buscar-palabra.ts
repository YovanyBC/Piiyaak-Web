import { db } from "@/lib/db"

/** Normaliza una forma para compararla: minúsculas, apóstrofos rectos, sin espacios sobrantes. */
export function claveForma(s: string) {
  return s.toLowerCase().replace(/[’´`‘]/g, "'").replace(/\s+/g, " ").trim()
}

/** Palabras publicadas, con o sin audio, para enlazar relatos y sonidos al diccionario. */
export async function palabrasPublicadas() {
  return db.dictionaryWord.findMany({
    where: { status: "PUBLISHED" },
    select: { id: true, spanish: true, nasaYuwe: true, audioUrl: true },
  })
}
