import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { ErrorSugerencia } from "@/lib/fichas/sugerencias"
import { agregarAsistente, agregarFichas, agregarSugeridas, editarTaller, eliminarTaller, detalleTaller, guardarActa, quitarAsistente } from "@/lib/fichas/talleres"

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: Request, { params }: Ctx) {
  const { session, error } = await requireAuth()
  if (error) return error
  const { id } = await params
  const d = await detalleTaller(db, session.user, id)
  if (!d) return NextResponse.json({ message: "No existe" }, { status: 404 })
  return NextResponse.json(d)
}

/**
 * PATCH: una acción por llamada.
 * { fichaIds: [...] } agrega a la agenda · { sugeridas: 10 } agrega fichas sin
 * escritura de este territorio · { asistente: { nombre, papel } }
 * · { quitarAsistente: personaId } · { acta: "..." }
 */
export async function PATCH(req: Request, { params }: Ctx) {
  const { session, error } = await requireAuth()
  if (error) return error
  const { id } = await params
  try {
    const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
    if (Array.isArray(b.fichaIds)) {
      const n = await agregarFichas(db, session.user, id, b.fichaIds.filter((x): x is string => typeof x === "string").slice(0, 200))
      return NextResponse.json({ agregadas: n })
    }
    if (typeof b.sugeridas === "number") {
      return NextResponse.json({ agregadas: await agregarSugeridas(db, session.user, id, b.sugeridas) })
    }
    if (b.asistente && typeof b.asistente === "object") {
      const a = b.asistente as Record<string, unknown>
      const personaId = await agregarAsistente(db, session.user, id, { nombre: String(a.nombre ?? ""), papel: String(a.papel ?? "") })
      return NextResponse.json({ personaId })
    }
    if (typeof b.quitarAsistente === "string") {
      await quitarAsistente(db, session.user, id, b.quitarAsistente)
      return NextResponse.json({ ok: true })
    }
    if (typeof b.fecha === "string" || typeof b.lugar === "string") {
      await editarTaller(db, session.user, id, {
        fecha: typeof b.fecha === "string" ? b.fecha : undefined,
        lugar: typeof b.lugar === "string" ? b.lugar : undefined,
      })
      return NextResponse.json({ ok: true })
    }
    if (typeof b.acta === "string") {
      await guardarActa(db, session.user, id, b.acta)
      return NextResponse.json({ ok: true })
    }
    return NextResponse.json({ message: "Acción no válida" }, { status: 400 })
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[talleres] editar", e)
    return NextResponse.json({ message: "No se pudo guardar" }, { status: 500 })
  }
}

/** DELETE: eliminar el taller (solo admin; p. ej. un taller de prueba). */
export async function DELETE(_req: Request, { params }: Ctx) {
  const { session, error } = await requireAuth()
  if (error) return error
  const { id } = await params
  try {
    await eliminarTaller(db, session.user, id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof ErrorSugerencia) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[talleres] eliminar", e)
    return NextResponse.json({ message: "No se pudo eliminar" }, { status: 500 })
  }
}
