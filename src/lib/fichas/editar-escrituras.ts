/**
 * Panel: editar las escrituras de una ficha por territorio y sus audios.
 * Lo que se agrega aquí queda «según la fuente» (sin validar): la
 * validación sigue siendo comunitaria. La escritura principal se cambia
 * desde el formulario de la palabra (así no se separan las dos bases).
 */
import { actualizarEjemplosSeguro } from "@/lib/ejemplos/actualizar-forma"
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
      temas: { select: { temaId: true } },
      escrituras: {
        where: { eliminadoEn: null },
        orderBy: [{ principal: "desc" }, { creadoEn: "asc" }],
        include: { audios: { where: { eliminadoEn: null }, orderBy: { creadoEn: "asc" } } },
      },
    },
  })
  if (!ficha) return null
  const assetIds = ficha.escrituras.flatMap((e) => e.audios.map((a) => a.mediaAssetId))
  const [assets, territorios, fuentes, word, temas] = await Promise.all([
    assetIds.length ? db.mediaAsset.findMany({ where: { id: { in: assetIds } }, select: { id: true, objectKey: true } }) : [],
    db.territorio.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
    db.fuente.findMany({ orderBy: { codigo: "asc" }, select: { id: true, codigo: true, corto: true, nombre: true, tipo: true, anio: true } }),
    db.dictionaryWord.findUnique({ where: { id: fichaId }, select: { spanish: true, nasaYuwe: true, audioUrl: true } }),
    db.tema.findMany({ select: { id: true, nombre: true, padreId: true }, orderBy: { nombre: "asc" } }),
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
      aportante: (e.rasgos as { aportante?: string } | null)?.aportante ?? null,
      significado: (e.rasgos as { significado?: string } | null)?.significado ?? null,
      estado: e.estado,
      principal: e.principal,
      audios: e.audios.map((a) => ({ id: a.id, url: url.get(a.mediaAssetId) ?? null, nota: a.nota, estado: a.estado })),
    })),
    territorios,
    fuentes,
    temasFicha: ficha.temas.map((t) => t.temaId),
    temas: temas
      .filter((t) => t.padreId)
      .map((t) => ({ id: t.id, nombre: `${temas.find((p) => p.id === t.padreId)?.nombre ?? ""} › ${t.nombre}` }))
      .concat(temas.filter((t) => !t.padreId && !temas.some((h) => h.padreId === t.id)).map((t) => ({ id: t.id, nombre: t.nombre })))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
  }
}

/** Cambiar los temas de una ficha (desde el panel). */
export async function guardarTemas(db: Db, fichaId: string, temaIds: string[], responsable: string) {
  const validos = new Set((await db.tema.findMany({ where: { id: { in: temaIds } }, select: { id: true } })).map((t) => t.id))
  const ids = [...new Set(temaIds)].filter((id) => validos.has(id))
  await db.$transaction(async (tx) => {
    await tx.fichaTema.deleteMany({ where: { fichaId } })
    if (ids.length) await tx.fichaTema.createMany({ data: ids.map((temaId) => ({ fichaId, temaId })) })
    await registrarVersion(tx, fichaId, { cambio: "panel", campo: "temas", despues: ids, responsable })
    await regenerarPublicada(tx, fichaId)
  })
  return ids.length
}

/**
 * Copiar una forma a otros territorios que la escriben igual: crea una
 * escritura por territorio (misma forma, fuente y referencia) y comparte
 * los audios ya grabados (no hay que grabar «Kiwe» diez veces).
 */
export async function copiarATerritorios(db: Db, escrituraId: string, territorioIds: string[], responsable: string) {
  const e = await db.escritura.findUnique({ where: { id: escrituraId }, include: { audios: { where: { eliminadoEn: null } } } })
  if (!e) throw new ErrorSugerencia("La escritura no existe", 404)
  const yaEstan = new Set(
    (
      await db.escritura.findMany({
        where: { fichaId: e.fichaId, forma: e.forma, eliminadoEn: null, estado: { not: "RETIRADO" } },
        select: { territorioId: true },
      })
    ).map((x) => x.territorioId)
  )
  const destino = [...new Set(territorioIds)].filter((t) => t && !yaEstan.has(t))
  if (!destino.length) return 0
  await db.$transaction(async (tx) => {
    for (const territorioId of destino) {
      const nueva = await tx.escritura.create({
        data: {
          codigo: await codigoLibre(tx),
          fichaId: e.fichaId,
          forma: e.forma,
          formaBusqueda: e.formaBusqueda,
          territorioId,
          alfabeto: alfabetoDe(e.forma, territorioId),
          // La fuente NO se copia: lo que dice una cartilla de un territorio
          // no vale como fuente para otro. La copia queda a cargo del equipo
          // PIIYAAK y sin validar; se copian solo la escritura y el audio.
          fuenteId: null,
          rasgos: { copiaDe: e.codigo, responsable: "PIIYAAK" } as Prisma.InputJsonValue,
          origen: "PROPIO",
          estado: "SEGUN_FUENTE",
          principal: false,
        },
      })
      for (const a of e.audios)
        await tx.audio.create({
          data: { escrituraId: nueva.id, mediaAssetId: a.mediaAssetId, nota: a.nota, estado: "SEGUN_FUENTE", creadoPor: a.creadoPor },
        })
    }
    await registrarVersion(tx, e.fichaId, { cambio: "panel", campo: "escritura de territorio", despues: `${e.forma} copiada a ${destino.join(", ")}`, responsable })
    await regenerarPublicada(tx, e.fichaId)
  })
  return destino.length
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
  const territorioIds = Array.isArray(i.territorioIds)
    ? (i.territorioIds as unknown[]).map((t) => limpio(t, 64)).filter(Boolean)
    : [limpio(i.territorioId, 64)].filter(Boolean)
  const territorioId = territorioIds[0] ?? ""
  const fuenteId = limpio(i.fuenteId, 64) || null
  const referencia = limpio(i.referencia) || null
  // Persona que aportó la forma (p. ej. un hablante del territorio).
  const aportante = limpio(i.aportante, 120) || null
  const significado = limpio(i.significado, 190) || null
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
        rasgos: referencia || aportante || significado ? ({ ...(referencia ? { referencia } : {}), ...(aportante ? { aportante } : {}), ...(significado ? { significado } : {}) } as Prisma.InputJsonValue) : undefined,
        origen: fuenteId ? "FUENTE" : "PROPIO",
        estado: "SEGUN_FUENTE",
        principal: false,
      },
    })
    await registrarVersion(tx, fichaId, { cambio: "panel", campo: "escritura de territorio", antes: null, despues: `${forma} (${territorioIds.join(", ")})`, referencia, responsable })
    return e
  }).then(async (e) => {
    // Los demás territorios escogidos reciben la misma forma (sin escribirla otra vez).
    if (territorioIds.length > 1) await copiarATerritorios(db, e.id, territorioIds.slice(1), responsable)
    else await regenerarPublicada(db, fichaId)
    return e
  })
}

/**
 * Kwẽe Zi'j es la forma principal del diccionario. Si la ficha solo tenía la de
 * otro territorio y se le agrega la de Kwẽe Zi'j, esa pasa a ser la principal;
 * la otra se conserva en su territorio, con su audio.
 */
export async function preferirKweeZij(db: Db, escrituraId: string, responsable: string, userId: string): Promise<boolean> {
  const e = await db.escritura.findUnique({ where: { id: escrituraId }, select: { id: true, fichaId: true, forma: true, territorioId: true, principal: true } })
  if (!e || e.territorioId !== "wila" || e.principal) return false
  const [anterior, w] = await Promise.all([
    db.escritura.findFirst({ where: { fichaId: e.fichaId, principal: true, eliminadoEn: null }, select: { id: true, forma: true, territorioId: true, audios: { where: { eliminadoEn: null }, select: { mediaAssetId: true } } } }),
    db.dictionaryWord.findUnique({ where: { id: e.fichaId }, select: { nasaYuwe: true, audioUrl: true } }),
  ])
  if (!w || !anterior || anterior.territorioId === "wila") return false
  const base = (process.env.R2_PUBLIC_BASE_URL ?? "").replace(/\/$/, "")
  let audioAnterior: string | null = null
  if (w.audioUrl) {
    const key = base && w.audioUrl.startsWith(`${base}/`) ? w.audioUrl.slice(base.length + 1) : null
    const asset = key ? await db.mediaAsset.findUnique({ where: { objectKey: key }, select: { id: true } }) : null
    // Sin saber qué audio es, no se toca nada: mejor que perderlo.
    if (!asset) return false
    if (!anterior.audios.some((a) => a.mediaAssetId === asset.id)) audioAnterior = asset.id
  }
  await db.$transaction(async (tx) => {
    if (audioAnterior)
      await tx.audio.create({ data: { escrituraId: anterior.id, mediaAssetId: audioAnterior, estado: "SEGUN_FUENTE", creadoPor: userId } })
    await tx.escritura.updateMany({ where: { fichaId: e.fichaId, principal: true }, data: { principal: false } })
    await tx.escritura.update({ where: { id: e.id }, data: { principal: true } })
    await tx.dictionaryWord.update({ where: { id: e.fichaId }, data: { nasaYuwe: e.forma, audioUrl: null } })
    await tx.auditLog.create({
      data: { action: "UPDATE", entity: "DictionaryWord", entityId: e.fichaId, changes: JSON.stringify({ nasaYuwe: { before: w.nasaYuwe, after: e.forma }, responsable }), userId, wordId: e.fichaId },
    })
    await bumpContentVersion(tx)
    await registrarVersion(tx, e.fichaId, { cambio: "panel", campo: "escritura principal", antes: `${anterior.forma} (${anterior.territorioId})`, despues: `${e.forma} (wila)`, responsable })
    await regenerarPublicada(tx, e.fichaId)
  })
  return true
}

/**
 * Acciones sobre una escritura: editar (forma, territorio, fuente,
 * referencia), retirar (no la principal), agregar o quitar un audio.
 */
export async function editarEscritura(db: Db, escrituraId: string, input: unknown, responsable: string, userId: string) {
  const i = (input ?? {}) as Record<string, unknown>
  const e = await db.escritura.findUnique({ where: { id: escrituraId } })
  if (!e) throw new ErrorSugerencia("La escritura no existe", 404)

  if (Array.isArray(i.copiarA)) {
    const n = await copiarATerritorios(db, escrituraId, (i.copiarA as unknown[]).map((t) => limpio(t, 64)).filter(Boolean), responsable)
    return { ok: true, copiadas: n }
  }

  // Una forma que quedó en borrador al migrar: pasa a «según la fuente» (Recopilación PIIYAAK), con su ficha y su traducción.
  if (i.publicar === true) {
    if (e.estado !== "BORRADOR") throw new ErrorSugerencia("Solo se publica una forma que está en borrador.")
    await db.$transaction(async (tx) => {
      await tx.escritura.update({ where: { id: e.id }, data: { estado: "SEGUN_FUENTE" } })
      await tx.audio.updateMany({ where: { escrituraId: e.id, estado: "BORRADOR", eliminadoEn: null }, data: { estado: "SEGUN_FUENTE" } })
      await tx.ficha.updateMany({ where: { id: e.fichaId, estado: "BORRADOR" }, data: { estado: "SEGUN_FUENTE" } })
      await tx.glosa.updateMany({ where: { fichaId: e.fichaId, estado: "BORRADOR", eliminadoEn: null }, data: { estado: "SEGUN_FUENTE" } })
      await registrarVersion(tx, e.fichaId, { cambio: "panel", campo: "escritura de territorio", antes: `${e.forma} (borrador)`, despues: `${e.forma} (${e.territorioId})`, responsable })
      await regenerarPublicada(tx, e.fichaId)
    })
    return { ok: true }
  }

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
  // Lo que quiere decir en este territorio, si no es lo mismo que en la ficha.
  if ("significado" in i) {
    const s = limpio(i.significado, 190)
    if (s) rasgos.significado = s
    else delete rasgos.significado
  }
  if ("aportante" in i) {
    const a = limpio(i.aportante, 120)
    if (a) rasgos.aportante = a
    else delete rasgos.aportante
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
        // Sin fuente, la forma queda a cargo de PIIYAAK.
        ...(fuenteId !== e.fuenteId ? { origen: fuenteId ? ("FUENTE" as const) : ("PROPIO" as const) } : {}),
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
  // Los ejemplos de ese territorio siguen la escritura nueva.
  if (forma !== e.forma) await actualizarEjemplosSeguro(db, { fichaId: e.fichaId, territorioId, antes: e.forma, despues: forma })
  return { ok: true }
}
