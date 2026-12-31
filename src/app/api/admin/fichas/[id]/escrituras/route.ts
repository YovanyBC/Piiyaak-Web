import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { agregarEscritura, preferirKweeZij } from "@/lib/fichas/editar-escrituras"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"

/** POST /api/admin/fichas/[id]/escrituras { forma, territorioId, fuenteId?, referencia? } */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireRole("editor")
  if (error) return error
  const { id } = await params
  try {
    const u = session!.user
    const e = await agregarEscritura(db, id, await req.json().catch(() => null), u.name || u.email || u.id)
    const principal = await preferirKweeZij(db, e.id, u.name || u.email || u.id, u.id).catch((x) => {
      // La forma ya quedó guardada: no se devuelve un error por esto.
      console.error("[escrituras] principal", x)
      return false
    })
    return NextResponse.json({ id: e.id, principal }, { status: 201 })
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[escrituras] agregar", e)
    return NextResponse.json({ message: "No se pudo agregar" }, { status: 500 })
  }
}
