import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"
import { crearTaller, listarTalleres } from "@/lib/fichas/talleres"

/** GET: lista de talleres. POST: crear un taller { territorioId, fecha, lugar?, fichaIds? }. */
export async function GET(req: NextRequest) {
  const { error } = await requireAuth()
  if (error) return error
  return NextResponse.json({ talleres: await listarTalleres(db, req.nextUrl.searchParams.get("territorio")) })
}

export async function POST(req: NextRequest) {
  const { session, error } = await requireAuth()
  if (error) return error
  try {
    const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
    const t = await crearTaller(db, session.user, {
      territorioId: String(b.territorioId ?? ""),
      fecha: String(b.fecha ?? ""),
      lugar: typeof b.lugar === "string" ? b.lugar : undefined,
      fichaIds: Array.isArray(b.fichaIds) ? b.fichaIds.filter((x): x is string => typeof x === "string").slice(0, 200) : undefined,
    })
    return NextResponse.json({ id: t.id }, { status: 201 })
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[talleres] crear", e)
    return NextResponse.json({ message: "No se pudo crear el taller" }, { status: 500 })
  }
}
