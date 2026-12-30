/** Aplicar una sugerencia aprobada sobre un ejemplo (sin dependencias, para usarla desde sugerencias.ts). */
import { normalizaForma } from "@/lib/nasa-yuwe/normaliza"

export type TextoEjemplo = { lenta: string; rapida: string | null; es: string }

/** Lo que se aplica al aprobarse una sugerencia de ejemplo (dentro de la transacción del voto). */
export async function aplicarSugerenciaEjemplo(
  tx: { ejemplo: { update: (a: { where: { id: string }; data: Record<string, unknown> }) => Promise<unknown> } },
  ejemploId: string,
  contenido: Record<string, unknown>
) {
  const v = (contenido.valor ?? {}) as Partial<TextoEjemplo>
  const data: Record<string, unknown> = { estado: "VALIDADO" }
  if (contenido.campo === "ejemplo") {
    if (v.lenta) data.lenta = normalizaForma(v.lenta)
    if (v.rapida !== undefined) data.rapida = v.rapida ? normalizaForma(v.rapida) : null
    if (v.es) data.es = v.es
  }
  await tx.ejemplo.update({ where: { id: ejemploId }, data })
}

