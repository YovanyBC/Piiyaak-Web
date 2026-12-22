/**
 * Audios por territorio, en lote. Puede subir:
 *  - admin y editor: en cualquier territorio; se publican de una vez.
 *  - representantes del territorio: se publican de una vez.
 *  - colaboradores del territorio: quedan «en revisión» hasta que un
 *    representante (o el equipo) los apruebe.
 * Cada archivo se relaciona con las escrituras DE ESE TERRITORIO por su forma
 * exacta (respeta saltillo, tildes y nasales; no distingue mayúsculas); si
 * varias fichas tienen la misma forma, va a todas, salvo que el nombre traiga
 * la palabra en español entre paréntesis: «Uh (águila).mp3».
 */
import type { PrismaClient } from "@prisma/client"
import { claveExacta, normalizeStem, separarPista } from "@/lib/media/bulk-match"
import { publicUrl } from "@/lib/r2"
import { registrarVersion } from "./retirar"
import { regenerarPublicada } from "./publicada-db"

export type Modo = "directo" | "revision"
type Usuario = { id: string; role?: string | null; name?: string | null; email?: string | null }

const vigente = (ahora: Date) => ({ desde: { lte: ahora }, OR: [{ hasta: null }, { hasta: { gt: ahora } }] })

/** Territorios donde la persona puede subir audios, y cómo. */
export async function permisosAudio(db: PrismaClient, u: Usuario, ahora = new Date()) {
  const terrs = await db.territorio.findMany({ where: { id: { not: "nd" } }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } })
  if (u.role === "admin" || u.role === "editor") return terrs.map((t) => ({ ...t, modo: "directo" as Modo, aprueba: true }))
  const miembros = await db.miembroTerritorio.findMany({ where: { userId: u.id, ...vigente(ahora) }, select: { territorioId: true, rol: true } })
  return terrs
    .map((t) => {
      const roles = miembros.filter((m) => m.territorioId === t.id).map((m) => m.rol)
      if (roles.includes("REPRESENTANTE")) return { ...t, modo: "directo" as Modo, aprueba: true }
      if (roles.includes("COLABORADOR")) return { ...t, modo: "revision" as Modo, aprueba: false }
      return null
    })
    .filter((t): t is NonNullable<typeof t> => t !== null)
}

export async function modoEn(db: PrismaClient, u: Usuario, territorioId: string): Promise<{ modo: Modo; aprueba: boolean } | null> {
  const p = (await permisosAudio(db, u)).find((t) => t.id === territorioId)
  return p ? { modo: p.modo, aprueba: p.aprueba } : null
}

/** Relaciona nombres de archivo con escrituras del territorio. */
export async function planAudios(db: PrismaClient, territorioId: string, nombres: string[]) {
  const escrituras = await db.escritura.findMany({
    where: { territorioId, eliminadoEn: null },
    select: { id: true, forma: true, fichaId: true },
  })
  const palabras = await db.dictionaryWord.findMany({
    where: { id: { in: [...new Set(escrituras.map((e) => e.fichaId))] } },
    select: { id: true, spanish: true },
  })
  const es = new Map(palabras.map((p) => [p.id, p.spanish]))
  const porForma = new Map<string, typeof escrituras>()
  for (const e of escrituras) {
    const k = claveExacta(e.forma)
    porForma.set(k, [...(porForma.get(k) ?? []), e])
  }
  return nombres.map((nombre) => {
    const { forma, pista } = separarPista(nombre)
    let c = porForma.get(claveExacta(forma)) ?? []
    if (pista && c.length > 1) {
      const p = normalizeStem(pista)
      const f = c.filter((e) => {
        const sp = normalizeStem(es.get(e.fichaId) ?? "")
        return sp === p || sp.startsWith(p + " ") || sp.split(/\s*[,/;()]\s*/).includes(p)
      })
      if (f.length) c = f
    }
    return {
      archivo: nombre,
      escrituras: c.map((e) => ({ id: e.id, forma: e.forma, spanish: es.get(e.fichaId) ?? "" })),
      motivo: c.length ? null : "No hay una forma igual en este territorio",
    }
  })
}

/** Guarda un audio ya subido en una o varias escrituras del territorio. */
export async function guardarAudio(
  db: PrismaClient,
  p: { territorioId: string; objectKey: string; escrituraIds: string[]; hablante: { personaId?: string | null; nombre?: string | null }; usuario: Usuario; modo: Modo }
) {
  const asset = await db.mediaAsset.findUnique({ where: { objectKey: p.objectKey }, select: { id: true } })
  if (!asset) throw new Error("No se encontró el audio subido")
  const escrituras = await db.escritura.findMany({
    where: { id: { in: p.escrituraIds }, territorioId: p.territorioId, eliminadoEn: null },
    select: { id: true, fichaId: true, forma: true },
  })
  if (escrituras.length === 0) throw new Error("Escoge al menos una palabra de este territorio")
  let hablanteId = p.hablante.personaId || null
  const nombre = p.hablante.nombre?.trim()
  if (!hablanteId && nombre) {
    const ya = await db.persona.findFirst({ where: { nombre, territorioId: p.territorioId } })
    hablanteId = ya?.id ?? (await db.persona.create({ data: { nombre, rol: "hablante", territorioId: p.territorioId } })).id
  }
  const estado = p.modo === "directo" ? "SEGUN_FUENTE" : "EN_REVISION"
  const responsable = p.usuario.name || p.usuario.email || p.usuario.id
  await db.$transaction(async (tx) => {
    for (const e of escrituras) {
      await tx.audio.create({
        data: { escrituraId: e.id, mediaAssetId: asset.id, hablanteId, territorioHablante: p.territorioId, estado, creadoPor: p.usuario.id },
      })
      if (estado === "SEGUN_FUENTE") {
        await registrarVersion(tx, e.fichaId, { cambio: "audios por territorio", campo: "audio", despues: `audio de ${e.forma} (${p.territorioId})`, responsable })
        await regenerarPublicada(tx, e.fichaId)
      }
    }
  })
  return { guardados: escrituras.length, estado }
}

/** Audios en revisión de los territorios que la persona puede aprobar. */
export async function pendientes(db: PrismaClient, territorioIds: string[]) {
  const audios = await db.audio.findMany({
    where: { estado: "EN_REVISION", eliminadoEn: null, escritura: { territorioId: { in: territorioIds } } },
    include: { escritura: { select: { forma: true, territorioId: true, fichaId: true } }, hablante: { select: { nombre: true } } },
    orderBy: { creadoEn: "asc" },
    take: 200,
  })
  const assets = await db.mediaAsset.findMany({ where: { id: { in: audios.map((a) => a.mediaAssetId) } }, select: { id: true, objectKey: true } })
  const url = new Map(assets.map((a) => [a.id, publicUrl(a.objectKey)]))
  return audios.map((a) => ({
    id: a.id,
    forma: a.escritura.forma,
    territorioId: a.escritura.territorioId,
    hablante: a.hablante?.nombre ?? null,
    url: url.get(a.mediaAssetId) ?? null,
  }))
}

export async function decidirAudio(db: PrismaClient, audioId: string, aprobar: boolean, usuario: Usuario, territoriosQueAprueba: string[]) {
  const a = await db.audio.findUnique({ where: { id: audioId }, include: { escritura: { select: { territorioId: true, fichaId: true, forma: true } } } })
  if (!a || a.estado !== "EN_REVISION") throw new Error("Este audio ya no está en revisión")
  if (!a.escritura.territorioId || !territoriosQueAprueba.includes(a.escritura.territorioId)) throw new Error("No puedes revisar audios de este territorio")
  await db.$transaction(async (tx) => {
    await tx.audio.update({ where: { id: a.id }, data: { estado: aprobar ? "SEGUN_FUENTE" : "RECHAZADO" } })
    if (aprobar) {
      await registrarVersion(tx, a.escritura.fichaId, {
        cambio: "audios por territorio",
        campo: "audio",
        despues: `audio de ${a.escritura.forma} (${a.escritura.territorioId}) aprobado`,
        responsable: usuario.name || usuario.email || usuario.id,
      })
      await regenerarPublicada(tx, a.escritura.fichaId)
    }
  })
  return { ok: true }
}

export async function hablantesDe(db: PrismaClient, territorioId: string) {
  return db.persona.findMany({ where: { territorioId }, select: { id: true, nombre: true }, orderBy: { nombre: "asc" } })
}
