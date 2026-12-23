import { db } from "@/lib/db"
import { TODOS_LOS_SONIDOS, sugerirEjemplo, type CandidataEjemplo } from "@/lib/alfabeto"

export type SonidoVista = {
  id: string
  audioUrl: string | null
  ejemplo: CandidataEjemplo | null
  /** true si el ejemplo lo eligió el equipo; false si es la sugerencia automática. */
  ejemploElegido: boolean
}

/** Todos los sonidos con su grabación y su ejemplo (elegido o sugerido). */
export async function sonidosConEjemplos(): Promise<SonidoVista[]> {
  const [palabras, guardados] = await Promise.all([
    db.dictionaryWord.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, nasaYuwe: true, spanish: true, audioUrl: true },
    }),
    db.sonidoAlfabeto.findMany().catch(() => []),
  ])
  type Guardado = { id: string; audioUrl: string | null; ejemploId: string | null }
  const lista = palabras as CandidataEjemplo[]
  const porId = new Map(lista.map((p): [string, CandidataEjemplo] => [p.id, p]))
  const g = new Map((guardados as Guardado[]).map((s): [string, Guardado] => [s.id, s]))
  return TODOS_LOS_SONIDOS.map((id) => {
    const s = g.get(id)
    const elegido = s?.ejemploId ? porId.get(s.ejemploId) ?? null : null
    return {
      id,
      audioUrl: s?.audioUrl ?? null,
      ejemplo: (elegido ?? sugerirEjemplo(id, lista)) as CandidataEjemplo | null,
      ejemploElegido: !!elegido,
    }
  })
}
