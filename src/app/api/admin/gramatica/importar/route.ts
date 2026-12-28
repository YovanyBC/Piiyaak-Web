import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { ErrorGramatica, importarCsv } from "@/lib/gramatica/datos"

/** POST { csv } — importa formas de Kwẽe Zi'j desde una hoja (columnas raiz, forma, significado…). */
export async function POST(req: Request) {
  const { session, error } = await requireRole("editor")
  if (error) return error
  const b = ((await req.json().catch(() => null)) ?? {}) as { csv?: unknown }
  if (typeof b.csv !== "string" || b.csv.length > 500_000) return NextResponse.json({ message: "Falta la hoja (texto CSV)." }, { status: 400 })
  try {
    return NextResponse.json(await importarCsv(db, b.csv, session!.user.id))
  } catch (e) {
    if (e instanceof ErrorGramatica) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[gramatica] importar", e)
    return NextResponse.json({ message: "No se pudo importar" }, { status: 500 })
  }
}
