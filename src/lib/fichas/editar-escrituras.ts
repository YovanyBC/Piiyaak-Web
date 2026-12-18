/**
 * Panel: editar las escrituras de una ficha por territorio y sus audios.
 * Lo que se agrega aquí queda «según la fuente» (sin validar): la
 * validación sigue siendo comunitaria. La escritura principal se cambia
 * desde el formulario de la palabra (así no se separan las dos bases).
 */
import type { Prisma, PrismaClient } from "@prisma/client"
import { bumpContentVersion } from "@/lib/content-version"
import { claveBusqueda, normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import { alfabetoDe } from "./clasificacion"
import { regenerarPublicada } from "./publicada-db"
import { registrarVersion } from "./retirar"
import { ErrorSugerencia } from "./sugerencias"

type Db = PrismaClient

const limpio = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "")

export async function detalleFichaAdmin(db: Db, fichaId: string) {
  const ficha = await db.ficha.findUnique({
    where: { id: fichaId },
    include: {
      glosas: { where: { principal: true } },
      escrituras: {
        where: { eliminadoEn: null },
        orderBy: [{ principal: "desc" }, { creadoEn: "asc" }],
        include: { audios: { where: { eliminadoEn: null }, orderBy: { creadoEn: "asc" } } },
      },
    },
  })
  if (!ficha) return null
  const assetIds = ficha.escrituras.flatMap((e) => e.audios.map((a) => a.mediaAssetId))
  const [assets, territorios, fuentes, word] = await Promise.all([
    assetIds.length ? db.mediaAsset.findMany({ where: { id: { in: assetIds } }, select: { id: true, objectKey: true } }) : [],
    db.territorio.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
    db.fuente.findMany({ orderBy: { codigo: "asc" }, select: { id: true, codigo: true, corto: true } }),
    db.dictionaryWord.findUnique({ where: { id: fichaId }, select: { spanish: true, nasaYuwe: true, audioUrl: true } }),
  ])
  const base = (process.env.R2_PUBLIC_BASE_URL ?? "").replace(/\/$/, "")
  const url = new Map((assets as { id: string; objectKey: string }[]).map((a) => [a.id, `${base}/${a.objectKey}`] as const))
  return {
    id: ficha.id,
    codigo: ficha.codigo,
    spanish: word?.spanish ?? ficha.glosas[0]?.texto ?? "",
    audioPrincipal: word?.audioUrl ?? null,
    escrituras: ficha.escrituras.map((e) => ({
      id: e.id,
      forma: e.forma,
      territorioId: e.territorioId,
      fuenteId: e.fuenteId,
      referencia: (e.rasgos as { referencia?: string } | null)?.referencia ?? null,
      estado: e.estado,
      principal: e.principal,
      audios: e.audios.map((a) => ({ id: a.id, url: url.get(a.mediaAssetId) ?? null, nota: a.nota, estado: a.estado })),
    })),
    territorios,
    fuentes,
  }
}

async function codigoLibre(tx: Prisma.TransactionClient) {
  let n = (await tx.escritura.count()) + 1
  for (;;) {
    const codigo = `F-${String(n).padStart(5, "0")}`
    if (!(await tx.escritura.findUnique({ where: { codigo }, select: { id: true } }))) return codigo
    n++
  }
}

export async function agregarEscritura(db: Db, fichaId: string, input: unknown, responsable: string) {
  const i = (input ?? {}) as Record<string, unknown>
  const forma = normalizaForma(limpio(i.forma, 200))
  const territorioId = limpio(i.territorioId, 64)
  const fuenteId = limpio(i.fuenteId, 64) || null
  const referencia = limpio(i.referencia) || null
  if (!forma || !territorioId) throw new ErrorSugerencia("Faltan la forma o el territorio")
  if (!(await db.ficha.findUnique({ where: { id: fichaId }, select: { id: true } }))) throw new ErrorSugerencia("La ficha no existe", 404)
  return db.$transaction(async (tx) => {
    const e = await tx.escritura.create({
      data: {
        codigo: await codigoLibre(tx),
        fichaId,
        forma,
        formaBusqueda: claveBusqueda(forma),
        territorioId,
        alfabeto: alfabetoDe(forma, territorioId),
        fuenteId,
        rasgos: referencia ? ({ referencia } as Prisma.InputJsonValue) : undefined,
        origen: fuenteId ? "FUENTE" : "PROPIO",
        estado: "SEGUN_FUENTE",
        principal: false,
      },
    })
    await registrarVersion(tx, fichaId, { cambio: "panel", campo: "escritura de territorio", antes: null, despues: `${forma} (${territorioId})`, referencia, responsable })
    await regenerarPublicada(tx, fichaId)
    return e
  })
}

/**
 * Acciones sobre una escritura: editar (forma, territorio, fuente,
 * referencia), retirar (no la principal), agregar o quitar un audio.
 */
export async function editarEscritura(db: Db, escrituraId: string, input: unknown, responsable: string, userId: string) {
  const i = (input ?? {}) as Record<string, unknown>
  const e = await db.escritura.findUnique({ where: { id: escrituraId } })
  if (!e) throw new ErrorSugerencia("La escritura no existe", 404)

  if (i.retirar === true) {
    if (e.principal) throw new ErrorSugerencia("La escritura principal no se retira aquí: archiva la palabra o cámbiala.")
    await db.$transaction(async (tx) => {
      await tx.escritura.update({ where: { id: e.id }, data: { estado: "RETIRADO" } })
      await registrarVersion(tx, e.fichaId, { cambio: "panel", campo: "escritura de territorio", antes: `${e.forma} (${e.territorioId})`, despues: null, responsable })
      await regenerarPublicada(tx, e.fichaId)
    })
    return { ok: true }
  }

  if (typeof i.audioObjectKey === "string") {
    const asset = await db.mediaAsset.findUnique({ where: { objectKey: i.audioObjectKey }, select: { id: true } })
    if (!asset) throw new ErrorSugerencia("No se encontró el audio subido")
    await db.$transaction(async (tx) => {
      await tx.audio.create({
        data: {
          escrituraId: e.id,
          mediaAssetId: asset.id,
          nota: limpio(i.audioNota, 500) || null,
          estado: "SEGUN_FUENTE",
          creadoPor: userId,
        },
      })
      await registrarVersion(tx, e.fichaId, { cambio: "panel", campo: "audio", despues: `audio de ${e.forma} (${e.territorioId})`, responsable })
      await regenerarPublicada(tx, e.fichaId)
    })
    return { ok: true }
  }

  if (typeof i.quitarAudio === "string") {
    await db.$transaction(async (tx) => {
      await tx.audio.updateMany({ where: { id: i.quitarAudio as string, escrituraId: e.id }, data: { eliminadoEn: new Date() } })
      await registrarVersion(tx, e.fichaId, { cambio: "panel", campo: "audio", antes: `audio de ${e.forma}`, despues: null, responsable })
      await regenerarPublicada(tx, e.fichaId)
    })
    return { ok: true }
  }

  const forma = "forma" in i ? normalizaForma(limpio(i.forma, 200)) : e.forma
  if (!forma) throw new ErrorSugerencia("La forma no puede quedar vacía")
  const territorioId = "territorioId" in i ? limpio(i.territorioId, 64) || e.territorioId : e.territorioId
  const fuenteId = "fuenteId" in i ? limpio(i.fuenteId, 64) || null : e.fuenteId
  const rasgos = { ...((e.rasgos as Record<string, unknown> | null) ?? {}) }
  if ("referencia" in i) {
    const r = limpio(i.referencia)
    if (r) rasgos.referencia = r
    else delete rasgos.referencia
  }
  await db.$transaction(async (tx) => {
    await tx.escritura.update({
      where: { id: e.id },
      data: {
        forma,
        formaBusqueda: claveBusqueda(forma),
        territorioId,
        alfabeto: alfabetoDe(forma, territorioId),
        fuenteId,
        rasgos: rasgos as Prisma.InputJsonValue,
        ...(forma !== e.forma && e.estado === "VALIDADO" ? { estado: "SEGUN_FUENTE" as const } : {}),
      },
    })
    if (e.principal && forma !== e.forma) {
      const w = await tx.dictionaryWord.findUnique({ where: { id: e.fichaId }, select: { nasaYuwe: true } })
      if (w) {
        await tx.dictionaryWord.update({ where: { id: e.fichaId }, data: { nasaYuwe: forma } })
        await tx.auditLog.create({
          data: { action: "UPDATE", entity: "DictionaryWord", entityId: e.fichaId, changes: JSON.stringify({ nasaYuwe: { from: w.nasaYuwe, to: forma }, responsable }), userId, wordId: e.fichaId },
        })
        await bumpContentVersion(tx)
      }
    }
    await registrarVersion(tx, e.fichaId, {
      cambio: "panel",
      campo: "escritura de territorio",
      antes: `${e.forma} (${e.territorioId})`,
      despues: `${forma} (${territorioId})`,
      responsable,
    })
    await regenerarPublicada(tx, e.fichaId)
  })
  return { ok: true }
}
