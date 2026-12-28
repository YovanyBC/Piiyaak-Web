import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { editarClase, ErrorGramatica, gramaticaDeFicha, type CambiosClase } from "@/lib/gramatica/datos"

const fallo = (e: unknown) =>
  e instanceof ErrorGramatica
    ? NextResponse.json({ message: e.message }, { status: e.status })
    : (console.error("[gramatica]", e), NextResponse.json({ message: "Error interno" }, { status: 500 }))

/** GET — clase y formas de la ficha (editor/admin). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireRole("editor")
  if (error) return error
  try {
    return NextResponse.json(await gramaticaDeFicha(db, (await params).id))
  } catch (e) {
    return fallo(e)
  }
}

/** PATCH { claseRaiz?, claseVerbo?, vocalImperfectivo?, raizLarga?, lexicoEstado? } */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireRole("editor")
  if (error) return error
  try {
    return NextResponse.json(await editarClase(db, (await params).id, ((await req.json().catch(() => null)) ?? {}) as CambiosClase))
  } catch (e) {
    return fallo(e)
  }
}
