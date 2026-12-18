/**
 * «Mi territorio»: cuando la persona escoge un territorio, las listas
 * (búsqueda, palabra del día, sugeridas, destacadas) muestran la forma de
 * ese territorio si la palabra la tiene. Si no la tiene, queda la principal.
 * Nunca falla: sin tablas de fichas (o en pruebas) devuelve las palabras tal cual.
 */
import type { PrismaClient } from "@prisma/client"

export type ConTerritorio<T> = T & { nasaYuwePrincipal?: string; formaDelTerritorio?: boolean }

export function territorioDeLaUrl(url: string): string | null {
  try {
    const t = new URL(url).searchParams.get("territorio")
    return t && /^[a-z0-9-]{2,40}$/.test(t) ? t : null
  } catch {
    return null
  }
}

export async function aplicarTerritorio<T extends { id: string; nasaYuwe: string }>(
  db: PrismaClient,
  palabras: T[],
  territorioId: string | null
): Promise<ConTerritorio<T>[]> {
  if (!territorioId || palabras.length === 0) return palabras
  try {
    const esc = await db.escritura.findMany({
      where: {
        fichaId: { in: palabras.map((p) => p.id) },
        territorioId,
        eliminadoEn: null,
        estado: { in: ["VALIDADO", "SEGUN_FUENTE"] },
      },
      orderBy: [{ estado: "desc" }, { creadoEn: "asc" }],
      select: { fichaId: true, forma: true },
    })
    const forma = new Map<string, string>()
    for (const e of esc) if (!forma.has(e.fichaId)) forma.set(e.fichaId, e.forma)
    return palabras.map((p) => {
      const f = forma.get(p.id)
      return f && f !== p.nasaYuwe ? { ...p, nasaYuwe: f, nasaYuwePrincipal: p.nasaYuwe, formaDelTerritorio: true } : p
    })
  } catch {
    return palabras
  }
}
