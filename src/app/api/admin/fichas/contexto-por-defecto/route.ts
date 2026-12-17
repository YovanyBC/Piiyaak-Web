import { NextRequest, NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { bumpContentVersion } from "@/lib/content-version"
import { esContextoPorDefecto } from "@/lib/fichas/contexto"
import { sincronizarSeguro } from "@/lib/fichas/sincronizar"

/**
 * POST /api/admin/fichas/contexto-por-defecto[?aplicar=1] (solo admin)
 * Quita del «contexto cultural» las etiquetas que vinieron por defecto. Sin
 * `aplicar` solo lista. Cada palabra cambiada queda en la bitácora con su
 * texto anterior (se puede recuperar).
 */
export async function POST(req: NextRequest) {
  const { session, error } = await requireRole("admin")
  if (error) return error
  const aplicar = req.nextUrl.searchParams.get("aplicar") === "1"
  const palabras = await db.dictionaryWord.findMany({
    where: { culturalContext: { not: null } },
    select: { id: true, spanish: true, culturalContext: true },
  })
  const quitar = palabras.filter((p) => esContextoPorDefecto(p.culturalContext))
  const conservar = palabras.filter((p) => !esContextoPorDefecto(p.culturalContext))
  if (!aplicar)
    return NextResponse.json({
      quitar: quitar.length,
      etiquetas: [...new Set(quitar.map((p) => p.culturalContext))],
      conservar: conservar.map((p) => ({ spanish: p.spanish, culturalContext: p.culturalContext })),
    })
  const userId = session!.user.id
  await db.$transaction(
    async (tx) => {
      for (const p of quitar) {
        await tx.dictionaryWord.update({ where: { id: p.id }, data: { culturalContext: null } })
        await tx.auditLog.create({
          data: {
            action: "UPDATE",
            entity: "DictionaryWord",
            entityId: p.id,
            changes: JSON.stringify({ culturalContext: { from: p.culturalContext, to: null }, motivo: "Etiqueta por defecto, no era contexto cultural" }),
            userId,
            wordId: p.id,
          },
        })
      }
      if (quitar.length) await bumpContentVersion(tx)
    },
    { timeout: 60_000 }
  )
  await sincronizarSeguro(db, quitar.map((p) => p.id), session!.user.name || session!.user.email || undefined)
  return NextResponse.json({ quitadas: quitar.length, conservadas: conservar.length })
}
