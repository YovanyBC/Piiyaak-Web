import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { editarEjemplo, ErrorEjemplo, type CambiosEjemplo } from "@/lib/ejemplos/ejemplos"

/**
 * PATCH { lenta?, rapida?, es?, territorioId?, estado?, enlaces?: [{orden, fichaId|null}] }
 * Revisar un ejemplo: corregir, enlazar palabras, publicar, validar o archivar (RETIRADO).
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireRole("editor")
  if (error) return error
  const { id } = await params
  const b = ((await req.json().catch(() => null)) ?? {}) as CambiosEjemplo
  try {
    await editarEjemplo(db, id, b)
    await db.auditLog
      .create({ data: { action: "UPDATE", entity: "Ejemplo", entityId: id, userId: session!.user.id, changes: JSON.stringify(b).slice(0, 2000) } })
      .catch(() => {})
    return NextResponse.json({ id })
  } catch (e) {
    if (e instanceof ErrorEjemplo) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[admin/ejemplos] editar", e)
    return NextResponse.json({ message: "No se pudo guardar" }, { status: 500 })
  }
}
