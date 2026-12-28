import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { cargarGramaticaInicial } from "@/lib/gramatica/datos"

/** POST (admin) — carga inicial idempotente: sufijos y prefijos, clase de los verbos y formas de Kwẽe Zi'j. */
export async function POST() {
  const { session, error } = await requireRole("admin")
  if (error) return error
  try {
    const rep = await cargarGramaticaInicial(db, session!.user.id)
    await db.auditLog
      .create({ data: { action: "CREATE", entity: "Gramatica", entityId: "carga-inicial", userId: session!.user.id, changes: JSON.stringify(rep).slice(0, 4000) } })
      .catch(() => {})
    return NextResponse.json(rep)
  } catch (e) {
    console.error("[gramatica] cargar", e)
    return NextResponse.json({ message: "No se pudo cargar: " + (e as Error).message }, { status: 500 })
  }
}
