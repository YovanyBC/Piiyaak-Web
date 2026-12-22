import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { guardarAudio, modoEn } from "@/lib/fichas/audios-territorio"

/** POST { territorioId, objectKey, escrituraIds, hablante: { personaId? | nombre? } } */
export async function POST(req: Request) {
  const { session, error } = await requireAuth()
  if (error) return error
  const u = session.user as { id: string; role?: string; name?: string | null; email?: string | null }
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>
  const territorioId = typeof b.territorioId === "string" ? b.territorioId : ""
  const permiso = await modoEn(db, u, territorioId)
  if (!permiso) return NextResponse.json({ message: "No puedes subir audios en este territorio" }, { status: 403 })
  const h = (b.hablante ?? {}) as { personaId?: string; nombre?: string }
  try {
    const r = await guardarAudio(db, {
      territorioId,
      objectKey: String(b.objectKey ?? ""),
      escrituraIds: Array.isArray(b.escrituraIds) ? b.escrituraIds.filter((x): x is string => typeof x === "string") : [],
      hablante: { personaId: typeof h.personaId === "string" ? h.personaId : null, nombre: typeof h.nombre === "string" ? h.nombre.slice(0, 120) : null },
      usuario: u,
      modo: permiso.modo,
    })
    return NextResponse.json(r)
  } catch (e) {
    return NextResponse.json({ message: (e as Error).message }, { status: 400 })
  }
}
