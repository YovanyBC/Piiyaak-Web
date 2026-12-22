import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { decidirAudio, permisosAudio } from "@/lib/fichas/audios-territorio"

/** POST { aprobar: boolean } → aprueba o rechaza un audio en revisión. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireAuth()
  if (error) return error
  const u = session.user as { id: string; role?: string; name?: string | null; email?: string | null }
  const b = (await req.json().catch(() => ({}))) as { aprobar?: boolean }
  const aprueba = (await permisosAudio(db, u)).filter((t) => t.aprueba).map((t) => t.id)
  try {
    return NextResponse.json(await decidirAudio(db, (await params).id, b.aprobar === true, u, aprueba))
  } catch (e) {
    return NextResponse.json({ message: (e as Error).message }, { status: 400 })
  }
}
