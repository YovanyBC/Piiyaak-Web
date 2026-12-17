/**
 * Retirar una ficha: ARCHIVA (nunca borra). Exige motivo. Si se indica una
 * ficha que se conserva (duplicados), las favoritas y el historial de las
 * personas pasan a ella. Deja registro en la bitácora y en el historial.
 * No sube la versión de contenido: lo hace quien llama, una vez por lote.
 */
import type { Prisma, PrismaClient } from "@prisma/client"

type Tx = Prisma.TransactionClient | PrismaClient

export async function retirarFicha(
  tx: Tx,
  p: { fichaId: string; conservarId?: string | null; motivo: string; autorId: string; responsable: string }
): Promise<{ retirada: boolean; tocaPublico: boolean }> {
  if (!p.motivo?.trim()) throw new Error("Retirar exige un motivo")
  const ficha = await tx.ficha.findUnique({ where: { id: p.fichaId }, select: { estado: true } })
  if (!ficha || ficha.estado === "RETIRADO") return { retirada: false, tocaPublico: false }

  if (p.conservarId) {
    const favs = await tx.favorite.findMany({ where: { wordId: p.fichaId }, select: { id: true, userId: true } })
    for (const fav of favs) {
      const ya = await tx.favorite.findFirst({ where: { userId: fav.userId, wordId: p.conservarId } })
      if (ya) await tx.favorite.delete({ where: { id: fav.id } })
      else await tx.favorite.update({ where: { id: fav.id }, data: { wordId: p.conservarId } })
    }
    const vistas = await tx.viewHistory.findMany({ where: { wordId: p.fichaId }, select: { id: true, userId: true } })
    for (const vh of vistas) {
      const ya = await tx.viewHistory.findFirst({ where: { userId: vh.userId, wordId: p.conservarId } })
      if (ya) await tx.viewHistory.delete({ where: { id: vh.id } })
      else await tx.viewHistory.update({ where: { id: vh.id }, data: { wordId: p.conservarId } })
    }
  }

  let tocaPublico = false
  const w = await tx.dictionaryWord.findUnique({ where: { id: p.fichaId }, select: { status: true } })
  if (w && w.status !== "ARCHIVED") {
    await tx.dictionaryWord.update({ where: { id: p.fichaId }, data: { status: "ARCHIVED" } })
    await tx.auditLog.create({
      data: {
        action: "ARCHIVE",
        entity: "DictionaryWord",
        entityId: p.fichaId,
        changes: JSON.stringify({
          status: { from: w.status, to: "ARCHIVED" },
          responsable: p.responsable,
          motivo: p.motivo,
          conservada: p.conservarId ?? null,
        }),
        userId: p.autorId,
        wordId: p.fichaId,
      },
    })
    tocaPublico = true
  }
  await tx.ficha.update({ where: { id: p.fichaId }, data: { estado: "RETIRADO" } })
  await tx.glosa.updateMany({ where: { fichaId: p.fichaId }, data: { estado: "RETIRADO" } })
  await tx.escritura.updateMany({ where: { fichaId: p.fichaId }, data: { estado: "RETIRADO" } })
  await tx.fichaPublicada.deleteMany({ where: { fichaId: p.fichaId } })
  return { retirada: true, tocaPublico }
}

/** Siguiente número de versión de una ficha. */
export async function siguienteVersion(tx: Tx, fichaId: string): Promise<number> {
  const u = await tx.version.aggregate({ where: { elemento: "FICHA", elementoId: fichaId }, _max: { numero: true } })
  return (u._max.numero ?? 0) + 1
}

export async function registrarVersion(
  tx: Tx,
  fichaId: string,
  datos: Record<string, unknown>,
  sugerenciaId?: string
) {
  const numero = await siguienteVersion(tx, fichaId)
  await tx.version.create({
    data: {
      elemento: "FICHA",
      elementoId: fichaId,
      numero,
      datos: JSON.parse(JSON.stringify(datos)) as Prisma.InputJsonValue,
      sugerenciaId: sugerenciaId ?? null,
    },
  })
  return numero
}
