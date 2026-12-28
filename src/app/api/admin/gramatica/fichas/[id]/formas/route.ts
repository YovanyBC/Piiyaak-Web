import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { agregarForma, ErrorGramatica, type NuevaForma } from "@/lib/gramatica/datos"

/** POST { escrituraId, forma, significado?, rasgos?, fuente? } — registra una forma de la ficha. */
export async function POST(req: Request) {
  const { session, error } = await requireRole("editor")
  if (error) return error
  try {
    const f = await agregarForma(db, ((await req.json().catch(() => null)) ?? {}) as NuevaForma, session!.user.id)
    return NextResponse.json({ id: f.id, coincide: f.coincide, propuestaMotor: f.propuestaMotor }, { status: 201 })
  } catch (e) {
    if (e instanceof ErrorGramatica) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[gramatica] forma", e)
    return NextResponse.json({ message: "No se pudo guardar" }, { status: 500 })
  }
}
