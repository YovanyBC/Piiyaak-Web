import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit"
import { listarBandeja } from "@/lib/fichas/bandeja"
import { crearSugerencia, ErrorSugerencia, puedeSugerir, validarNueva } from "@/lib/fichas/sugerencias"

/**
 * GET /api/revision/sugerencias?territorio=wila&estado=ABIERTA&mias=1&pendientes=1
 * Bandeja de sugerencias (cualquier persona con sesión puede verla).
 *
 * POST /api/revision/sugerencias
 * Crea una sugerencia (CAMBIAR, CREAR o RETIRAR con motivo). Cualquier
 * persona con sesión puede proponer; nadie publica sola: se aplica cuando
 * los representantes del territorio la aprueban (75 % y mínimo de votos).
 */
export async function GET(req: NextRequest) {
  const { session, error } = await requireAuth()
  if (error) return error
  const q = req.nextUrl.searchParams
  const items = await listarBandeja(db, session.user.id, {
    territorioId: q.get("territorio"),
    estado: q.get("estado"),
    mias: q.get("mias") === "1",
    pendientesDe: q.get("pendientes") === "1" ? session.user.id : null,
  })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const { session, error } = await requireAuth()
  if (error) return error
  if (!(await puedeSugerir(db, session.user)))
    return NextResponse.json(
      { message: "Para proponer cambios, primero ofrécete como colaborador en Revisión comunitaria → Colaborar." },
      { status: 403 }
    )
  const { allowed, retryAfterMs } = checkRateLimit(`sugerencia:${session.user.id}`, 20, 60_000)
  if (!allowed) return rateLimitResponse(retryAfterMs)
  try {
    const input = validarNueva(await req.json().catch(() => null))
    const s = await crearSugerencia(db, input, session.user.id)
    return NextResponse.json({ id: s.id, estado: s.estado }, { status: 201 })
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[revision] crear", e)
    return NextResponse.json({ message: "No se pudo guardar la sugerencia" }, { status: 500 })
  }
}
