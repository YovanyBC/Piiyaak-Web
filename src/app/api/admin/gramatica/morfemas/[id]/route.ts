import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { editarMorfema, ErrorGramatica, type CambiosMorfema } from "@/lib/gramatica/datos"

/** PATCH { forma?, formaCorta?, significado?, ejemplo?, estado? } */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireRole("editor")
  if (error) return error
  const { id } = await params
  const b = ((await req.json().catch(() => null)) ?? {}) as CambiosMorfema
  try {
    await editarMorfema(db, id, b)
    await db.auditLog
      .create({ data: { action: "UPDATE", entity: "Morfema", entityId: id, userId: session!.user.id, changes: JSON.stringify(b).slice(0, 2000) } })
      .catch(() => {})
    return NextResponse.json({ id })
  } catch (e) {
    if (e instanceof ErrorGramatica) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[gramatica] morfema", e)
    return NextResponse.json({ message: "No se pudo guardar" }, { status: 500 })
  }
}
