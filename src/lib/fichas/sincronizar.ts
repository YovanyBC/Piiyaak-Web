/**
 * Puente mientras conviven las dos bases (fase de transición): el panel de
 * administración sigue editando `DictionaryWord` (lo que leen la web y la
 * app) y aquí se refleja en la ficha comunitaria, para que no se separen.
 *
 *  - Palabra sin ficha (p. ej. creada en el panel) → se crea su ficha:
 *    escritura principal de Kwẽe Zi'j (wila), fuente S01, «según la fuente».
 *  - Palabra con ficha → la traducción principal, la escritura principal,
 *    la categoría y la nota cultural se igualan a lo del panel.
 *  - Archivada en el panel → ficha retirada; publicada otra vez → visible.
 * Cada cambio deja una versión en el historial de la ficha.
 */
import { actualizarEjemplosSeguro } from "@/lib/ejemplos/actualizar-forma"
import type { Prisma, PrismaClient } from "@prisma/client"
import { claveBusqueda, normalizaForma, slugify } from "@/lib/nasa-yuwe/normaliza"
import { alfabetoDe } from "./clasificacion"
import { regenerarPublicada } from "./publicada-db"
import { registrarVersion } from "./retirar"

type Db = PrismaClient

export type CambioSync = { wordId: string; accion: "CREADA" | "ACTUALIZADA" | "RETIRADA" | "REACTIVADA"; cambios: string[] }

async function codigoLibre(tx: Prisma.TransactionClient, modelo: "ficha" | "escritura", prefijo: string) {
  let n = (modelo === "ficha" ? await tx.ficha.count() : await tx.escritura.count()) + 1
  for (;;) {
    const codigo = `${prefijo}-${String(n).padStart(5, "0")}`
    const ya =
      modelo === "ficha"
        ? await tx.ficha.findUnique({ where: { codigo }, select: { id: true } })
        : await tx.escritura.findUnique({ where: { codigo }, select: { id: true } })
    if (!ya) return codigo
    n++
  }
}

/** Revisa (y si `aplicar`, corrige) una palabra frente a su ficha. */
export async function sincronizarPalabra(db: Db, wordId: string, aplicar = true, responsable = "panel"): Promise<CambioSync | null> {
  const w = await db.dictionaryWord.findUnique({
    where: { id: wordId },
    select: { id: true, spanish: true, nasaYuwe: true, category: true, culturalContext: true, status: true },
  })
  if (!w) return null
  const ficha = await db.ficha.findUnique({
    where: { id: wordId },
    include: {
      glosas: { where: { principal: true, eliminadoEn: null } },
      escrituras: { where: { principal: true, eliminadoEn: null } },
    },
  })
  const categorias = new Set((await db.categoriaGramatical.findMany({ select: { id: true } })).map((c) => c.id))
  const categoriaId = w.category && categorias.has(w.category) ? w.category : null
  const forma = normalizaForma(w.nasaYuwe)
  const visible = w.status !== "ARCHIVED"

  if (!ficha) {
    if (!visible) return null
    if (!aplicar) return { wordId, accion: "CREADA", cambios: ["ficha nueva"] }
    await db.$transaction(async (tx) => {
      const codigo = await codigoLibre(tx, "ficha", "C")
      await tx.ficha.create({
        data: {
          id: w.id,
          codigo,
          slug: `${slugify(forma) || "ficha"}-${codigo.toLowerCase().replace("-", "")}`,
          categoriaId,
          notaCultural: w.culturalContext,
          estado: "SEGUN_FUENTE",
        },
      })
      await tx.glosa.create({
        data: { fichaId: w.id, texto: w.spanish, textoBusqueda: claveBusqueda(w.spanish), principal: true, estado: "SEGUN_FUENTE" },
      })
      await tx.escritura.create({
        data: {
          codigo: await codigoLibre(tx, "escritura", "F"),
          fichaId: w.id,
          forma,
          formaBusqueda: claveBusqueda(forma),
          territorioId: "wila",
          alfabeto: alfabetoDe(forma, "wila"),
          fuenteId: (await tx.fuente.findUnique({ where: { id: "fuente-s01" }, select: { id: true } }))?.id ?? null,
          origen: "FUENTE",
          estado: "SEGUN_FUENTE",
          principal: true,
        },
      })
      await registrarVersion(tx, w.id, { cambio: "panel", detalle: "Ficha creada desde el panel", responsable })
      await regenerarPublicada(tx, w.id)
    })
    return { wordId, accion: "CREADA", cambios: ["ficha nueva"] }
  }

  const cambios: string[] = []
  const glosa = ficha.glosas[0]
  const esc = ficha.escrituras[0]
  if (glosa && glosa.texto !== w.spanish) cambios.push(`español: ${glosa.texto} → ${w.spanish}`)
  if (esc && esc.forma !== forma) cambios.push(`escritura: ${esc.forma} → ${forma}`)
  if ((ficha.categoriaId ?? null) !== categoriaId && categoriaId) cambios.push(`categoría: ${ficha.categoriaId ?? "—"} → ${categoriaId}`)
  if ((ficha.notaCultural ?? null) !== (w.culturalContext ?? null)) cambios.push("nota cultural")
  let accion: CambioSync["accion"] = "ACTUALIZADA"
  if (!visible && ficha.estado !== "RETIRADO") {
    accion = "RETIRADA"
    cambios.push("archivada en el panel")
  } else if (visible && ficha.estado === "RETIRADO") {
    accion = "REACTIVADA"
    cambios.push("publicada de nuevo en el panel")
  }
  if (!cambios.length) return null
  if (!aplicar) return { wordId, accion, cambios }

  await db.$transaction(async (tx) => {
    if (glosa && glosa.texto !== w.spanish)
      await tx.glosa.update({ where: { id: glosa.id }, data: { texto: w.spanish, textoBusqueda: claveBusqueda(w.spanish) } })
    if (esc && esc.forma !== forma)
      await tx.escritura.update({
        where: { id: esc.id },
        // Si la comunidad la había validado y el panel la cambia, ya no es la
        // forma validada: vuelve a «según la fuente».
        data: {
          forma,
          formaBusqueda: claveBusqueda(forma),
          alfabeto: alfabetoDe(forma, esc.territorioId),
          ...(esc.estado === "VALIDADO" ? { estado: "SEGUN_FUENTE" as const } : {}),
        },
      })
    await tx.ficha.update({
      where: { id: w.id },
      data: {
        ...(categoriaId ? { categoriaId } : {}),
        notaCultural: w.culturalContext,
        ...(accion === "RETIRADA" ? { estado: "RETIRADO" } : accion === "REACTIVADA" ? { estado: "SEGUN_FUENTE" } : {}),
      },
    })
    if (accion === "REACTIVADA") {
      await tx.glosa.updateMany({ where: { fichaId: w.id, estado: "RETIRADO" }, data: { estado: "SEGUN_FUENTE" } })
      await tx.escritura.updateMany({ where: { fichaId: w.id, principal: true, estado: "RETIRADO" }, data: { estado: "SEGUN_FUENTE" } })
    }
    await registrarVersion(tx, w.id, { cambio: "panel", detalle: cambios.join("; "), responsable })
    await regenerarPublicada(tx, w.id)
  })
  if (esc && esc.forma !== forma) await actualizarEjemplosSeguro(db, { fichaId: w.id, territorioId: esc.territorioId, antes: esc.forma, despues: forma })
  return { wordId, accion, cambios }
}

/**
 * Para los cambios hechos en el panel: nunca hace fallar la operación del
 * panel (si la ficha no se puede sincronizar, se registra y se sigue).
 */
export async function sincronizarSeguro(db: Db, ids: string[], responsable?: string) {
  for (const id of ids) {
    try {
      await sincronizarPalabra(db, id, true, responsable)
    } catch (e) {
      console.error("[fichas] no se pudo sincronizar", id, e instanceof Error ? e.message : e)
    }
  }
}

/** Revisa todas las palabras (o las corrige con `aplicar`). */
export async function sincronizarTodas(db: Db, aplicar: boolean, responsable?: string) {
  const ids = (await db.dictionaryWord.findMany({ select: { id: true } })).map((w) => w.id)
  const out: CambioSync[] = []
  for (const id of ids) {
    const r = await sincronizarPalabra(db, id, aplicar, responsable)
    if (r) out.push(r)
  }
  return out
}
