import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { piezasDeTerritorio } from "@/lib/gramatica/datos"
import { ErrorVerbo, perfilDe } from "@/lib/gramatica/verbos-datos"
import { guardarPerfil } from "@/lib/gramatica/verbos-territorio"

type Ctx = { params: Promise<{ id: string }> }

/** GET — terminaciones de un territorio y cuáles tienen explicación, ficha y audio. */
export async function GET(_req: Request, { params }: Ctx) {
  const { error } = await requireRole("editor")
  if (error) return error
  const id = (await params).id
  const perfil = await perfilDe(db, id)
  return NextResponse.json({ perfil, piezas: await piezasDeTerritorio(db, id) })
}

/** PUT { estado, heredaDe, cambios } (admin): guarda solo lo propio del territorio. */
export async function PUT(req: Request, { params }: Ctx) {
  const { session, error } = await requireRole("admin")
  if (error) return error
  const id = (await params).id
  try {
    const u = session!.user as { id: string; name?: string | null; email?: string | null }
    const b = await req.json().catch(() => null)
    const perfil = await guardarPerfil(db, id, b, u.name || u.email || "panel")
    await db.auditLog.create({ data: { action: "UPDATE", entity: "PerfilVerbal", entityId: id, userId: u.id, changes: JSON.stringify(b).slice(0, 4000) } }).catch(() => {})
    return NextResponse.json({ perfil, piezas: await piezasDeTerritorio(db, id) })
  } catch (e) {
    if (e instanceof ErrorVerbo) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[gramatica] perfil", e)
    return NextResponse.json({ message: "No se pudo guardar. Si es la primera vez, falta aplicar la migración." }, { status: 500 })
  }
}
