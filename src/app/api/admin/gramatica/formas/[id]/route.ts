import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { editarForma, ErrorGramatica } from "@/lib/gramatica/datos"

/** PATCH { forma?, significado?, estado? } — corregir, validar o archivar (RETIRADO) una forma. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireRole("editor")
  if (error) return error
  try {
    const f = await editarForma(db, (await params).id, ((await req.json().catch(() => null)) ?? {}) as { forma?: string; significado?: string; estado?: string })
    return NextResponse.json({ id: f.id, coincide: f.coincide })
  } catch (e) {
    if (e instanceof ErrorGramatica) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[gramatica] editar forma", e)
    return NextResponse.json({ message: "No se pudo guardar" }, { status: 500 })
  }
}
