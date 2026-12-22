import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { modoEn } from "@/lib/fichas/audios-territorio"
import { subirAudio } from "@/lib/media/subir-audio"

/** POST multipart { file, territorioId } → sube el archivo y devuelve su clave. */
export async function POST(req: Request) {
  const { session, error } = await requireAuth()
  if (error) return error
  const form = await req.formData().catch(() => null)
  const file = form?.get("file")
  const territorioId = String(form?.get("territorioId") ?? "")
  if (!(file instanceof File)) return NextResponse.json({ message: "No llegó ningún archivo" }, { status: 400 })
  if (!(await modoEn(db, session.user as { id: string; role?: string }, territorioId)))
    return NextResponse.json({ message: "No puedes subir audios en este territorio" }, { status: 403 })
  try {
    const r = await subirAudio(db, file, `territorio-${territorioId}`, session.user.id)
    if (!r.ok) return NextResponse.json({ message: r.error }, { status: 400 })
    return NextResponse.json({ objectKey: r.objectKey })
  } catch (e) {
    console.error("[audios territorio] subir", e)
    return NextResponse.json({ message: "No se pudo subir el audio" }, { status: 500 })
  }
}
