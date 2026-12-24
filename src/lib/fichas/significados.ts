/**
 * Significados en español de una ficha (glosas) y unión de fichas.
 *
 * Una palabra en Nasa Yuwe suele tener varios sentidos en español (yuwe:
 * boca, lengua o idioma, tema; piiy: aprender, aprendizaje). La glosa
 * principal es el «español» de la palabra; las demás se agregan a medida que
 * aparecen ejemplos. Nada se borra: un significado quitado queda retirado.
 */
import type { PrismaClient } from "@prisma/client"
import { bumpContentVersion } from "@/lib/content-version"
import { claveBusqueda } from "@/lib/nasa-yuwe/normaliza"
import { audioRefToKey } from "@/lib/media/storage"
import { regenerarPublicada } from "./publicada-db"
import { registrarVersion } from "./retirar"
import { sincronizarSeguro } from "./sincronizar"
import { ErrorSugerencia } from "./sugerencias"

type Db = PrismaClient
const limpio = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "")

export async function listarSignificados(db: Db, fichaId: string) {
  return db.glosa.findMany({
    where: { fichaId, principal: false, eliminadoEn: null, estado: { not: "RETIRADO" } },
    orderBy: { creadoEn: "asc" },
    select: { id: true, texto: true, nota: true },
  })
}

export async function agregarSignificado(db: Db, fichaId: string, input: unknown, responsable: string) {
  const i = (input ?? {}) as Record<string, unknown>
  const texto = limpio(i.texto)
  const nota = limpio(i.nota, 500) || null
  if (!texto) throw new ErrorSugerencia("Escribe el significado")
  const ficha = await db.ficha.findUnique({ where: { id: fichaId }, include: { glosas: { where: { eliminadoEn: null, estado: { not: "RETIRADO" } } } } })
  if (!ficha) throw new ErrorSugerencia("La ficha no existe", 404)
  const clave = claveBusqueda(texto)
  if (ficha.glosas.some((g) => g.textoBusqueda === clave)) throw new ErrorSugerencia("Ese significado ya está en la ficha")
  const g = await db.$transaction(async (tx) => {
    const g = await tx.glosa.create({
      data: { fichaId, texto, textoBusqueda: clave, principal: false, nota, estado: "SEGUN_FUENTE", creadoPor: responsable },
    })
    await registrarVersion(tx, fichaId, { cambio: "panel", campo: "significado", antes: null, despues: texto, responsable })
    await bumpContentVersion(tx)
    return g
  })
  await regenerarPublicada(db, fichaId)
  return g
}

export async function quitarSignificado(db: Db, glosaId: string, responsable: string) {
  const g = await db.glosa.findUnique({ where: { id: glosaId } })
  if (!g || g.principal) throw new ErrorSugerencia("Ese significado no se puede quitar aquí", 400)
  await db.$transaction(async (tx) => {
    await tx.glosa.update({ where: { id: glosaId }, data: { estado: "RETIRADO" } })
    await registrarVersion(tx, g.fichaId, { cambio: "panel", campo: "significado", antes: g.texto, despues: null, responsable })
    await bumpContentVersion(tx)
  })
  await regenerarPublicada(db, g.fichaId)
}

/**
 * Une la ficha `origenId` dentro de `destinoId` (duplicados, o sentidos de
 * la misma palabra registrados aparte): el español del origen pasa a ser un
 * significado del destino, y sus formas, audios, ilustración, temas y
 * favoritos pasan al destino. El origen queda ARCHIVADO con el motivo; no se
 * borra ningún archivo.
 */
export async function unirFichas(db: Db, destinoId: string, origenId: string, responsable: string) {
  if (destinoId === origenId) throw new ErrorSugerencia("Elige dos fichas distintas")
  const [dw, ow] = await Promise.all([
    db.dictionaryWord.findUnique({ where: { id: destinoId } }),
    db.dictionaryWord.findUnique({ where: { id: origenId } }),
  ])
  if (!dw || !ow) throw new ErrorSugerencia("Alguna de las dos palabras no existe", 404)
  if (ow.status === "ARCHIVED") throw new ErrorSugerencia("La ficha a unir ya está archivada")
  const [df, of] = await Promise.all([
    db.ficha.findUnique({ where: { id: destinoId }, include: { escrituras: { where: { eliminadoEn: null } }, glosas: { where: { eliminadoEn: null } }, temas: true } }),
    db.ficha.findUnique({ where: { id: origenId }, include: { escrituras: { where: { eliminadoEn: null }, include: { audios: { where: { eliminadoEn: null } } } }, glosas: { where: { eliminadoEn: null } }, temas: true } }),
  ])
  if (!df || !of) throw new ErrorSugerencia("Alguna de las dos aún no tiene ficha", 404)

  const resumen: string[] = []
  await db.$transaction(async (tx) => {
    // 1) Significados: el español del origen y sus otras glosas.
    const yaHay = new Set(df.glosas.filter((g) => g.estado !== "RETIRADO").map((g) => g.textoBusqueda))
    for (const texto of [ow.spanish, ...of.glosas.filter((g) => !g.principal && g.estado !== "RETIRADO").map((g) => g.texto)]) {
      const k = claveBusqueda(texto)
      if (yaHay.has(k)) continue
      yaHay.add(k)
      await tx.glosa.create({ data: { fichaId: destinoId, texto, textoBusqueda: k, principal: false, estado: "SEGUN_FUENTE", creadoPor: responsable } })
      resumen.push(`significado «${texto}»`)
    }
    // 2) Formas escritas: las que el destino no tiene en ese territorio pasan como formas no principales.
    const clave = (forma: string, t: string | null) => `${claveBusqueda(forma)}|${t ?? ""}`
    const formasDestino = new Map(df.escrituras.filter((e) => e.estado !== "RETIRADO").map((e) => [clave(e.forma, e.territorioId), e.id]))
    for (const e of of.escrituras.filter((x) => x.estado !== "RETIRADO")) {
      const igual = formasDestino.get(clave(e.forma, e.territorioId))
      if (igual) {
        // Misma forma: solo pasan sus audios.
        if (e.audios.length) await tx.audio.updateMany({ where: { escrituraId: e.id, eliminadoEn: null }, data: { escrituraId: igual } })
        continue
      }
      await tx.escritura.update({ where: { id: e.id }, data: { fichaId: destinoId, principal: false } })
      formasDestino.set(clave(e.forma, e.territorioId), e.id)
      resumen.push(`forma «${e.forma}»`)
    }
    // 3) Audio e ilustración de la palabra: si al destino le faltan, toma los del origen.
    const datos: { audioUrl?: string; illustrationUrl?: string } = {}
    if (!dw.audioUrl && ow.audioUrl) datos.audioUrl = ow.audioUrl
    if (!dw.illustrationUrl && ow.illustrationUrl) datos.illustrationUrl = ow.illustrationUrl
    if (Object.keys(datos).length) await tx.dictionaryWord.update({ where: { id: destinoId }, data: datos })
    // Si los dos tenían audio distinto, el del origen queda como audio de su forma en el destino.
    if (dw.audioUrl && ow.audioUrl && dw.audioUrl !== ow.audioUrl) {
      const key = audioRefToKey(ow.audioUrl)
      const asset = key ? await tx.mediaAsset.findFirst({ where: { objectKey: key }, select: { id: true } }) : null
      const pOrigen = of.escrituras.find((e) => e.principal)
      const dondeVa = pOrigen ? formasDestino.get(clave(pOrigen.forma, pOrigen.territorioId)) : undefined
      if (asset && dondeVa) {
        await tx.audio.create({ data: { escrituraId: dondeVa, mediaAssetId: asset.id, estado: "SEGUN_FUENTE", nota: `Audio de «${ow.spanish}» (unida)`, creadoPor: responsable } })
        resumen.push("audio de la forma unida")
      }
    }
    // 4) Temas y favoritos.
    const temasDestino = new Set(df.temas.map((t) => t.temaId))
    for (const t of of.temas) if (!temasDestino.has(t.temaId)) await tx.fichaTema.create({ data: { fichaId: destinoId, temaId: t.temaId } })
    const favs = await tx.favorite.findMany({ where: { wordId: origenId }, select: { id: true, userId: true } })
    for (const f of favs) {
      const ya = await tx.favorite.findFirst({ where: { wordId: destinoId, userId: f.userId }, select: { id: true } })
      if (ya) await tx.favorite.delete({ where: { id: f.id } })
      else await tx.favorite.update({ where: { id: f.id }, data: { wordId: destinoId } })
    }
    // 5) El origen queda archivado con el motivo (no se borra nada).
    await tx.dictionaryWord.update({
      where: { id: origenId },
      data: { status: "ARCHIVED", culturalContext: [ow.culturalContext, `Unida con «${dw.spanish} · ${dw.nasaYuwe}».`].filter(Boolean).join(" ") },
    })
    await registrarVersion(tx, destinoId, { cambio: "panel", campo: "unión", antes: null, despues: `Se unió «${ow.spanish} · ${ow.nasaYuwe}»: ${resumen.join(", ") || "sin cambios"}`, responsable })
    await registrarVersion(tx, origenId, { cambio: "panel", campo: "unión", antes: null, despues: `Unida con «${dw.spanish} · ${dw.nasaYuwe}»`, responsable })
    await bumpContentVersion(tx)
  }, { timeout: 30000 })
  await sincronizarSeguro(db, [origenId, destinoId], responsable)
  await regenerarPublicada(db, destinoId)
  return { destinoId, origenId, movido: resumen }
}
