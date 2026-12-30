import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { editarEjemplo } from "@/lib/ejemplos/ejemplos"

/**
 * POST — vuelve a partir en raíz y sufijos las palabras de todos los ejemplos
 * (no archivados). Conserva los enlaces a fichas puestos a mano.
 */
export async function POST() {
  const { error } = await requireRole("editor")
  if (error) return error
  const ids = await db.ejemplo.findMany({ where: { eliminadoEn: null, estado: { not: "RETIRADO" } }, select: { id: true } })
  let ok = 0
  const fallos: string[] = []
  for (const { id } of ids) {
    try {
      await editarEjemplo(db, id, { reanalizar: true })
      ok++
    } catch (e) {
      console.error("[ejemplos] reanalizar", id, e)
      fallos.push(id)
    }
  }
  return NextResponse.json({ total: ids.length, ok, fallos })
}
