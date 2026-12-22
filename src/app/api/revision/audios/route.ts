import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { hablantesDe, pendientes, permisosAudio } from "@/lib/fichas/audios-territorio"

/**
 * GET /api/revision/audios?territorioId=… → territorios donde la persona
 * puede subir audios (y cómo), hablantes del territorio y audios en revisión
 * que puede aprobar.
 */
export async function GET(req: Request) {
  const { session, error } = await requireAuth()
  if (error) return error
  const u = session.user as { id: string; role?: string }
  const territorios = await permisosAudio(db, u)
  const t = new URL(req.url).searchParams.get("territorioId")
  const aprueba = territorios.filter((x) => x.aprueba).map((x) => x.id)
  return NextResponse.json({
    territorios,
    hablantes: t && territorios.some((x) => x.id === t) ? await hablantesDe(db, t) : [],
    pendientes: aprueba.length ? await pendientes(db, aprueba) : [],
  })
}
