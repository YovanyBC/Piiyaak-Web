import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { ErrorVerbo, leerDatosVerbo, perfilDe } from "@/lib/gramatica/verbos-datos"
import { guardarVerbos, leerHojaVerbos, revisarVerbos, type FilaParaGuardar } from "@/lib/gramatica/verbos-territorio"
import preparados from "../../../../../../prisma/data/gramatica/verbos_reglas_wila.json"

/**
 * POST { accion: "revisar", texto? , preparados?: true, territorio }
 *   → las filas con su ficha y lo que pasaría al guardar. No cambia nada.
 * POST { accion: "guardar", filas, territorio } → guarda las filas escogidas.
 */
export async function POST(req: Request) {
  const { session, error } = await requireRole("editor")
  if (error) return error
  const b = ((await req.json().catch(() => null)) ?? {}) as { accion?: string; texto?: unknown; preparados?: boolean; territorio?: unknown; filas?: unknown }
  const territorio = typeof b.territorio === "string" && b.territorio ? b.territorio : "wila"
  try {
    const perfil = await perfilDe(db, territorio)
    if (!perfil) throw new ErrorVerbo("Ese territorio aún no tiene terminaciones.")
    if (b.accion === "guardar") {
      if (!Array.isArray(b.filas) || !b.filas.length || b.filas.length > 400) throw new ErrorVerbo("Escoge los verbos que se van a guardar.")
      const filas = (b.filas as FilaParaGuardar[]).map((f) => {
        const datos = leerDatosVerbo(f.datos)
        if (!datos || typeof f.raiz !== "string" || !f.raiz.trim() || typeof f.espanol !== "string" || !f.espanol.trim()) throw new ErrorVerbo("Hay una fila incompleta.")
        return { ...f, datos }
      })
      const u = session!.user as { id: string; name?: string | null; email?: string | null }
      const rep = await guardarVerbos(db, territorio, filas, { id: u.id, nombre: u.name || u.email || "panel" })
      await db.auditLog.create({ data: { action: "UPDATE", entity: "Gramatica", entityId: `verbos-${territorio}`, userId: u.id, changes: JSON.stringify(rep).slice(0, 4000) } }).catch(() => {})
      return NextResponse.json(rep)
    }
    const texto = b.preparados ? JSON.stringify(preparados) : b.texto
    if (typeof texto !== "string" || texto.length > 500_000) throw new ErrorVerbo("Falta la hoja.")
    const filas = await revisarVerbos(db, territorio, leerHojaVerbos(texto))
    return NextResponse.json({ filas, perfil })
  } catch (e) {
    if (e instanceof ErrorVerbo) return NextResponse.json({ message: e.message }, { status: e.status })
    console.error("[gramatica] verbos", e)
    return NextResponse.json({ message: "No se pudo completar" }, { status: 500 })
  }
}
