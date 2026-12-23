import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { cambiarBase } from "@/lib/media/cambiar-base"

/** POST { de, a, aplicar? } — cambia la dirección base de los archivos (solo admin). */
export async function POST(req: Request) {
  const { error } = await requireRole("admin")
  if (error) return error
  const b = (await req.json().catch(() => ({}))) as { de?: string; a?: string; aplicar?: boolean }
  try {
    return NextResponse.json(await cambiarBase(db, String(b.de ?? ""), String(b.a ?? ""), b.aplicar === true))
  } catch (e) {
    return NextResponse.json({ message: (e as Error).message }, { status: 400 })
  }
}
