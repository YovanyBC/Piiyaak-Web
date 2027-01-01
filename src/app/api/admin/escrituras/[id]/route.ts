import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { editarEscritura } from "@/lib/fichas/editar-escrituras"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"

/**
 * PATCH /api/admin/escrituras/[id] (editor/admin)
 * { forma?, territorioId?, fuenteId?, referencia? } | { retirar: true } | { publicar: true } (de borrador)
 * | { audioObjectKey, audioNota? } (tras subir con /api/admin/upload-audio) | { quitarAudio: audioId }
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireRole("editor")
  if (error) return error
  const { id } = await params
  try {
    const u = session!.user
    return NextResponse.json(await editarEscritura(db, id, await req.json().catch(() => null), u.name || u.email || u.id, u.id))
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[escrituras] editar", e)
    return NextResponse.json({ message: "No se pudo guardar" }, { status: 500 })
  }
}
