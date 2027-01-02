import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { encuentroParaParticipar } from "@/lib/fichas/encuentros"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"

/** GET: las palabras del encuentro y lo que esta persona ya respondió. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireAuth()
  if (error) return error
  try {
    return NextResponse.json(await encuentroParaParticipar(db, session.user, (await params).id))
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    throw e
  }
}
