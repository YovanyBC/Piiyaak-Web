import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { actualizarEjemplosDeForma, ejemplosDesactualizados } from "@/lib/ejemplos/actualizar-forma"

/** GET — ejemplos cuya raíz quedó con la escritura anterior de su ficha (Theg / Thẽg). No cambia nada. */
export async function GET() {
  const { error } = await requireRole("editor")
  if (error) return error
  return NextResponse.json({ pendientes: await ejemplosDesactualizados(db) })
}

/** POST — los pone al día con la escritura vigente. */
export async function POST() {
  const { session, error } = await requireRole("editor")
  if (error) return error
  const pendientes = await ejemplosDesactualizados(db)
  let cambiados = 0
  for (const p of pendientes) cambiados += await actualizarEjemplosDeForma(db, p)
  await db.auditLog
    .create({ data: { action: "UPDATE", entity: "Ejemplo", entityId: "varios", userId: session!.user.id, changes: JSON.stringify({ formas: pendientes.map((p) => `${p.antes} → ${p.despues}`), cambiados }) } })
    .catch(() => {})
  return NextResponse.json({ cambiados, pendientes })
}
