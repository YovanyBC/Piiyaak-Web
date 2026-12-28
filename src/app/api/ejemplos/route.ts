import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit"
import { puedeSugerir } from "@/lib/fichas/sugerencias"
import { crearEjemplo, ejemplosDeFicha, ErrorEjemplo, validarEntrada } from "@/lib/ejemplos/ejemplos"

/** GET /api/ejemplos?ficha=ID — ejemplos visibles que contienen esa ficha. */
export async function GET(req: NextRequest) {
  const ficha = req.nextUrl.searchParams.get("ficha")
  if (!ficha) return NextResponse.json({ ejemplos: [] })
  const ejemplos = await ejemplosDeFicha(db, ficha).catch(() => [])
  return NextResponse.json({ ejemplos }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } })
}

/**
 * POST { lenta, rapida?, es, territorioId?, fichaId? } — propone un ejemplo.
 * Colaboradores: queda en revisión. Equipo (editor/admin): se publica como
 * «Propuesta PIIYAAK (sin validar)».
 */
export async function POST(req: NextRequest) {
  const { session, error } = await requireAuth()
  if (error) return error
  if (!(await puedeSugerir(db, session.user)))
    return NextResponse.json(
      { message: "Para proponer ejemplos, primero ofrécete como colaborador en Revisión comunitaria → Colaborar." },
      { status: 403 }
    )
  const { allowed, retryAfterMs } = checkRateLimit(`ejemplo:${session.user.id}`, 20, 60_000)
  if (!allowed) return rateLimitResponse(retryAfterMs)
  try {
    const entrada = validarEntrada(await req.json().catch(() => null))
    const equipo = session.user.role === "editor" || session.user.role === "admin"
    const e = await crearEjemplo(db, entrada, { creadoPor: session.user.id, equipo })
    return NextResponse.json(e, { status: 201 })
  } catch (e) {
    if (e instanceof ErrorEjemplo) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[ejemplos] crear", e)
    return NextResponse.json({ message: "No se pudo guardar el ejemplo" }, { status: 500 })
  }
}
