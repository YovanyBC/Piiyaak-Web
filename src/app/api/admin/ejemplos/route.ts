import { NextRequest, NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { crearEjemplo, ErrorEjemplo, listarEjemplos, validarEntrada } from "@/lib/ejemplos/ejemplos"

/** GET ?estado=&q= — bandeja de ejemplos (editor/admin). */
export async function GET(req: NextRequest) {
  const { error } = await requireRole("editor")
  if (error) return error
  const q = req.nextUrl.searchParams
  const ejemplos = await listarEjemplos(db, { estado: q.get("estado"), q: q.get("q") })
  return NextResponse.json({ ejemplos })
}

/** POST — ejemplo del equipo (se publica como Propuesta PIIYAAK, o Según la fuente si trae fuente). */
export async function POST(req: NextRequest) {
  const { session, error } = await requireRole("editor")
  if (error) return error
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
    const e = await crearEjemplo(db, validarEntrada(body), { creadoPor: session!.user.id, equipo: true })
    // Propuestas del motor de gramática: quedan por revisar (no se ven en el sitio hasta validarlas).
    if (body?.plantilla === "motor") await db.ejemplo.update({ where: { id: e.id }, data: { estado: "EN_REVISION", plantilla: "motor" } })
    return NextResponse.json(e, { status: 201 })
  } catch (e) {
    if (e instanceof ErrorEjemplo) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[admin/ejemplos] crear", e)
    return NextResponse.json({ message: "No se pudo guardar el ejemplo" }, { status: 500 })
  }
}
