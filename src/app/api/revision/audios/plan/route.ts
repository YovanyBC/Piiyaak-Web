import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { modoEn, planAudios } from "@/lib/fichas/audios-territorio"

/** POST { territorioId, archivos: string[] } → a qué palabras del territorio va cada archivo. */
export async function POST(req: Request) {
  const { session, error } = await requireAuth()
  if (error) return error
  const b = (await req.json().catch(() => ({}))) as { territorioId?: string; archivos?: unknown }
  const territorioId = typeof b.territorioId === "string" ? b.territorioId : ""
  if (!(await modoEn(db, session.user as { id: string; role?: string }, territorioId)))
    return NextResponse.json({ message: "No puedes subir audios en este territorio" }, { status: 403 })
  const archivos = Array.isArray(b.archivos) ? b.archivos.filter((x): x is string => typeof x === "string").slice(0, 300) : []
  return NextResponse.json({ plan: await planAudios(db, territorioId, archivos) })
}
