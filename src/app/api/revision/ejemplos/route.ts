import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { ejemplosParaRevision } from "@/lib/ejemplos/ejemplos"
import { revisionDeEjemplos } from "@/lib/ejemplos/revision"

/**
 * GET ?estado=(por-revisar|VALIDADO|todos)&q=&territorio=&id= — ejemplos para la
 * revisión comunitaria, con el estado de votación para quien mira.
 */
export async function GET(req: NextRequest) {
  const { session, error } = await requireAuth()
  if (error) return error
  const sp = req.nextUrl.searchParams
  const ejemplos = await ejemplosParaRevision(db, {
    estado: sp.get("estado"),
    q: sp.get("q"),
    territorio: sp.get("territorio"),
    id: sp.get("id"),
  })
  const rev = await revisionDeEjemplos(db, ejemplos.map((e) => e.id), session.user.id)
  return NextResponse.json(
    { ejemplos: ejemplos.map((e) => ({ ...e, revision: rev.get(e.id) ?? { puedeVotar: false, sugerencias: [] } })) },
    { headers: { "Cache-Control": "no-store" } }
  )
}
