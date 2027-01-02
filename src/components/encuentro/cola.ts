/**
 * En los encuentros la señal falla: la respuesta se guarda primero en el
 * celular y se envía cuando hay conexión. Una por palabra: la última vale.
 */
import type { Aporte } from "@/lib/fichas/aportes"

const clave = (id: string, persona: string) => `piiyaak:encuentro:${id}:${persona}`

export function leerCola(id: string, persona: string): Record<string, Aporte> {
  try {
    return JSON.parse(localStorage.getItem(clave(id, persona)) ?? "{}") as Record<string, Aporte>
  } catch {
    return {}
  }
}
function escribir(id: string, persona: string, c: Record<string, Aporte>) {
  try {
    if (Object.keys(c).length) localStorage.setItem(clave(id, persona), JSON.stringify(c))
    else localStorage.removeItem(clave(id, persona))
  } catch {
    // Sin almacenamiento: queda en la memoria de la pantalla.
  }
}
export function anotar(id: string, persona: string, fichaId: string, a: Aporte) {
  escribir(id, persona, { ...leerCola(id, persona), [fichaId]: a })
}

/** Envía lo pendiente. Devuelve cuántas quedan y, si el servidor la rechazó, el motivo. */
export async function enviarCola(id: string, persona: string): Promise<{ quedan: number; aviso: string }> {
  let aviso = ""
  for (const [fichaId, a] of Object.entries(leerCola(id, persona))) {
    const enviado = JSON.stringify(a)
    let r: Response
    try {
      r = await fetch(`/api/encuentros/${id}/fichas/${fichaId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: enviado })
    } catch {
      break // sin señal: se intenta después
    }
    if (!r.ok) {
      aviso = ((await r.json().catch(() => ({}))) as { message?: string }).message ?? "No se pudo guardar"
      break // se conserva: no se pierde lo que la persona escribió
    }
    const c = leerCola(id, persona)
    // Si la corrigió mientras se enviaba, se deja la nueva para el siguiente envío.
    if (JSON.stringify(c[fichaId]) === enviado) {
      delete c[fichaId]
      escribir(id, persona, c)
    }
  }
  return { quedan: Object.keys(leerCola(id, persona)).length, aviso }
}
