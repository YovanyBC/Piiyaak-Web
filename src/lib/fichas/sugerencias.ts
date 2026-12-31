/**
 * Sugerencias y votación (docs/modelo-fichas.md, informe «análisis de la base
 * de datos»). Todo cambio entra como sugerencia; nadie publica solo.
 *
 * Tipos:
 * - CAMBIAR: un campo de una escritura (forma), una glosa (texto) o la ficha
 *   (categoriaId, notaCultural). Si el valor propuesto es igual al actual,
 *   la sugerencia equivale a VALIDAR la forma tal como está.
 * - CREAR: una ficha nueva (español + Nasa Yuwe + territorio).
 * - RETIRAR: archivar una ficha; exige motivo.
 * Volver a una versión anterior = un CAMBIAR con el valor de esa versión.
 */
import { actualizarEjemplosSeguro } from "@/lib/ejemplos/actualizar-forma"
import { aplicarSugerenciaEjemplo } from "@/lib/ejemplos/revision-aplicar"
import type { Prisma, PrismaClient } from "@prisma/client"
import { bumpContentVersion } from "@/lib/content-version"
import { claveBusqueda, normalizaForma, slugify } from "@/lib/nasa-yuwe/normaliza"
import { regenerarPublicada } from "./publicada-db"
import { alfabetoDe } from "./clasificacion"
import { registrarVersion, retirarFicha } from "./retirar"
import { REGLA_POR_DEFECTO, resultadoVotacion, votosVigentes, type DecisionVoto, type Resultado } from "./votacion"

type Db = PrismaClient
type Tx = Prisma.TransactionClient | PrismaClient

export type Campo = "forma" | "texto" | "categoriaId" | "notaCultural"

export type NuevaSugerencia =
  | { tipo: "CAMBIAR"; elemento: "ESCRITURA" | "GLOSA" | "FICHA"; elementoId: string; campo: Campo; valor: string | null; comentario?: string }
  | { tipo: "CREAR"; spanish: string; nasaYuwe: string; territorioId: string; categoriaId?: string | null; notaCultural?: string | null; comentario?: string }
  | { tipo: "RETIRAR"; fichaId: string; motivo: string; conservarId?: string | null }
  | { tipo: "AGREGAR_ESCRITURA"; fichaId: string; territorioId: string; forma: string; comentario?: string }

export class ErrorSugerencia extends Error {
  constructor(
    message: string,
    public status = 400
  ) {
    super(message)
  }
}

const CAMPOS_POR_ELEMENTO: Record<string, Campo[]> = {
  ESCRITURA: ["forma"],
  GLOSA: ["texto"],
  FICHA: ["categoriaId", "notaCultural"],
}

const limpio = (s: unknown, max = 500) => (typeof s === "string" ? s.trim().slice(0, max) : "")

/** Valida la forma de una sugerencia nueva (sin tocar la base). */
export function validarNueva(input: unknown): NuevaSugerencia {
  const i = (input ?? {}) as Record<string, unknown>
  if (i.tipo === "CAMBIAR") {
    const elemento = i.elemento as string
    const campo = i.campo as Campo
    if (!CAMPOS_POR_ELEMENTO[elemento]?.includes(campo)) throw new ErrorSugerencia("Campo no válido para ese elemento")
    if (!limpio(i.elementoId, 64)) throw new ErrorSugerencia("Falta el elemento")
    const valor = i.valor === null ? null : limpio(i.valor, campo === "notaCultural" ? 4000 : 200)
    if ((campo === "forma" || campo === "texto") && !valor) throw new ErrorSugerencia("El valor no puede quedar vacío")
    return { tipo: "CAMBIAR", elemento: elemento as "ESCRITURA", elementoId: limpio(i.elementoId, 64), campo, valor, comentario: limpio(i.comentario, 1000) || undefined }
  }
  if (i.tipo === "CREAR") {
    const spanish = limpio(i.spanish, 200)
    const nasaYuwe = limpio(i.nasaYuwe, 200)
    const territorioId = limpio(i.territorioId, 64)
    if (!spanish || !nasaYuwe || !territorioId) throw new ErrorSugerencia("Faltan el español, el Nasa Yuwe o el territorio")
    return {
      tipo: "CREAR",
      spanish,
      nasaYuwe,
      territorioId,
      categoriaId: limpio(i.categoriaId, 64) || null,
      notaCultural: limpio(i.notaCultural, 4000) || null,
      comentario: limpio(i.comentario, 1000) || undefined,
    }
  }
  if (i.tipo === "RETIRAR") {
    const motivo = limpio(i.motivo, 1000)
    if (!motivo) throw new ErrorSugerencia("Retirar una ficha exige escribir el motivo")
    const fichaId = limpio(i.fichaId, 64)
    if (!fichaId) throw new ErrorSugerencia("Falta la ficha")
    const conservarId = limpio(i.conservarId, 64) || null
    if (conservarId === fichaId) throw new ErrorSugerencia("La ficha que se conserva debe ser otra")
    return { tipo: "RETIRAR", fichaId, motivo, conservarId }
  }
  if (i.tipo === "AGREGAR_ESCRITURA") {
    const fichaId = limpio(i.fichaId, 64)
    const territorioId = limpio(i.territorioId, 64)
    const forma = limpio(i.forma, 200)
    if (!fichaId || !territorioId || !forma) throw new ErrorSugerencia("Faltan la ficha, el territorio o la escritura")
    return { tipo: "AGREGAR_ESCRITURA", fichaId, territorioId, forma, comentario: limpio(i.comentario, 1000) || undefined }
  }
  throw new ErrorSugerencia("Tipo de sugerencia no válido")
}

async function territorioDeFicha(tx: Tx, fichaId: string) {
  const e = await tx.escritura.findFirst({
    where: { fichaId, eliminadoEn: null },
    orderBy: [{ principal: "desc" }, { creadoEn: "asc" }],
    select: { territorioId: true },
  })
  return e?.territorioId ?? "wila"
}

/** Crea la sugerencia con una foto del valor actual («antes»). */
export async function crearSugerencia(db: Db, input: NuevaSugerencia, autorId: string) {
  if (input.tipo === "CAMBIAR") {
    let fichaId: string
    let territorioId: string
    let antes: string | null
    if (input.elemento === "ESCRITURA") {
      const e = await db.escritura.findUnique({ where: { id: input.elementoId } })
      if (!e) throw new ErrorSugerencia("La escritura no existe", 404)
      fichaId = e.fichaId
      territorioId = e.territorioId ?? (await territorioDeFicha(db, e.fichaId))
      antes = e.forma
      input = { ...input, valor: normalizaForma(input.valor ?? "") }
    } else if (input.elemento === "GLOSA") {
      const g = await db.glosa.findUnique({ where: { id: input.elementoId } })
      if (!g) throw new ErrorSugerencia("La traducción no existe", 404)
      fichaId = g.fichaId
      territorioId = await territorioDeFicha(db, g.fichaId)
      antes = g.texto
    } else {
      const f = await db.ficha.findUnique({ where: { id: input.elementoId } })
      if (!f) throw new ErrorSugerencia("La ficha no existe", 404)
      if (input.campo === "categoriaId" && input.valor) {
        const cat = await db.categoriaGramatical.findUnique({ where: { id: input.valor } })
        if (!cat) throw new ErrorSugerencia("Categoría desconocida")
      }
      fichaId = f.id
      territorioId = await territorioDeFicha(db, f.id)
      antes = input.campo === "categoriaId" ? f.categoriaId : f.notaCultural
    }
    return db.sugerencia.create({
      data: {
        tipo: "CAMBIAR",
        elemento: input.elemento,
        elementoId: input.elementoId,
        fichaId,
        territorioId,
        contenido: { campo: input.campo, valor: input.valor, antes, comentario: input.comentario ?? null },
        autorId,
      },
    })
  }
  if (input.tipo === "CREAR") {
    const t = await db.territorio.findUnique({ where: { id: input.territorioId } })
    if (!t) throw new ErrorSugerencia("Territorio desconocido")
    return db.sugerencia.create({
      data: {
        tipo: "CREAR",
        elemento: "FICHA",
        territorioId: input.territorioId,
        contenido: {
          spanish: input.spanish,
          nasaYuwe: normalizaForma(input.nasaYuwe),
          categoriaId: input.categoriaId ?? null,
          notaCultural: input.notaCultural ?? null,
          comentario: input.comentario ?? null,
        },
        autorId,
      },
    })
  }
  if (input.tipo === "AGREGAR_ESCRITURA") {
    const ficha = await db.ficha.findUnique({ where: { id: input.fichaId }, select: { id: true } })
    if (!ficha) throw new ErrorSugerencia("La ficha no existe", 404)
    const t = await db.territorio.findUnique({ where: { id: input.territorioId }, select: { id: true, nombre: true } })
    if (!t) throw new ErrorSugerencia("Territorio desconocido")
    const forma = normalizaForma(input.forma)
    const ya = await db.escritura.findFirst({
      where: { fichaId: input.fichaId, territorioId: input.territorioId, eliminadoEn: null, estado: { not: "RETIRADO" } },
      select: { id: true, forma: true },
    })
    if (ya)
      throw new ErrorSugerencia(
        `Esta ficha ya tiene escritura de ese territorio («${ya.forma}»). Propón un cambio a esa escritura en lugar de agregar otra.`,
        409
      )
    return db.sugerencia.create({
      data: {
        tipo: "CREAR",
        elemento: "ESCRITURA",
        fichaId: input.fichaId,
        territorioId: input.territorioId,
        contenido: { forma, territorioId: t.id, territorio: t.nombre, comentario: input.comentario ?? null },
        autorId,
      },
    })
  }
  const f = await db.ficha.findUnique({ where: { id: input.fichaId } })
  if (!f) throw new ErrorSugerencia("La ficha no existe", 404)
  if (input.conservarId && !(await db.ficha.findUnique({ where: { id: input.conservarId } })))
    throw new ErrorSugerencia("La ficha que se conserva no existe", 404)
  return db.sugerencia.create({
    data: {
      tipo: "RETIRAR",
      elemento: "FICHA",
      elementoId: input.fichaId,
      fichaId: input.fichaId,
      territorioId: await territorioDeFicha(db, input.fichaId),
      contenido: { motivo: input.motivo, conservarId: input.conservarId ?? null },
      autorId,
    },
  })
}

/** ¿Tiene esta persona mandato vigente de representante en el territorio? */
export async function esRepresentante(db: Tx, userId: string, territorioId: string, ahora = new Date()) {
  const m = await db.miembroTerritorio.findFirst({
    where: {
      userId,
      territorioId,
      rol: "REPRESENTANTE",
      desde: { lte: ahora },
      OR: [{ hasta: null }, { hasta: { gt: ahora } }],
    },
  })
  return !!m
}

export async function reglaDe(db: Tx, territorioId: string | null) {
  if (!territorioId) return REGLA_POR_DEFECTO
  const t = await db.territorio.findUnique({ where: { id: territorioId }, select: { porcentajeAprobacion: true, minimoVotos: true } })
  return t ? { porcentaje: t.porcentajeAprobacion, minimo: t.minimoVotos } : REGLA_POR_DEFECTO
}

export async function estadoVotacion(db: Tx, sugerenciaId: string): Promise<Resultado & { regla: { porcentaje: number; minimo: number } }> {
  const s = await db.sugerencia.findUnique({ where: { id: sugerenciaId }, include: { revisiones: true } })
  if (!s) throw new ErrorSugerencia("La sugerencia no existe", 404)
  const regla = await reglaDe(db, s.territorioId)
  const vig = votosVigentes(
    s.revisiones.map((r) => ({ userId: r.userId, decision: r.decision, versionSugerencia: r.versionSugerencia, creadoEn: r.creadoEn })),
    s.version,
    s.autorId
  )
  return { ...resultadoVotacion(vig, regla), regla }
}

/**
 * Registra (o cambia) el voto de un representante. Si con ese voto la
 * sugerencia alcanza el 75 % con el mínimo de votos, se aplica en la misma
 * transacción.
 */
export async function votar(
  db: Db,
  p: { sugerenciaId: string; userId: string; responsable: string; decision: DecisionVoto; comentario?: string; tallerId?: string }
) {
  const s = await db.sugerencia.findUnique({ where: { id: p.sugerenciaId } })
  if (!s) throw new ErrorSugerencia("La sugerencia no existe", 404)
  if (s.estado !== "ABIERTA") throw new ErrorSugerencia("Esta sugerencia ya no está abierta a votación", 409)
  if (s.autorId === p.userId) throw new ErrorSugerencia("No se puede votar una sugerencia propia", 403)
  if (!s.territorioId || !(await esRepresentante(db, p.userId, s.territorioId)))
    throw new ErrorSugerencia("Solo votan los representantes con mandato vigente en este territorio", 403)
  if ((p.decision === "RECHAZAR" || p.decision === "PEDIR_CAMBIOS") && !p.comentario?.trim())
    throw new ErrorSugerencia("Para rechazar o pedir cambios hay que escribir un comentario")

  // Un voto de taller solo se asocia a un taller real del mismo territorio.
  const tallerId =
    p.tallerId && (await db.taller.findFirst({ where: { id: p.tallerId, territorioId: s.territorioId }, select: { id: true } }))
      ? p.tallerId
      : null

  return db.$transaction(async (tx) => {
    await tx.revision.upsert({
      where: {
        sugerenciaId_versionSugerencia_userId: { sugerenciaId: s.id, versionSugerencia: s.version, userId: p.userId },
      },
      create: {
        sugerenciaId: s.id,
        versionSugerencia: s.version,
        territorioId: s.territorioId,
        userId: p.userId,
        decision: p.decision,
        comentario: p.comentario?.trim() || null,
        tallerId,
      },
      update: { decision: p.decision, comentario: p.comentario?.trim() || null, creadoEn: new Date(), ...(tallerId ? { tallerId } : {}) },
    })
    const resultado = await estadoVotacion(tx, s.id)
    let aplicada = false
    if (resultado.aprobada) {
      await aplicarSugerencia(tx, s.id, p.responsable)
      aplicada = true
    }
    return { ...resultado, aplicada }
  })
}

const AUDIT = (tx: Tx, wordId: string, userId: string, changes: Record<string, unknown>) =>
  tx.auditLog.create({
    data: { action: "UPDATE", entity: "DictionaryWord", entityId: wordId, changes: JSON.stringify(changes), userId, wordId },
  })

async function codigoEscrituraLibre(tx: Tx, base: string) {
  let c = base
  for (let i = 2; await tx.escritura.findUnique({ where: { codigo: c }, select: { id: true } }); i++) c = `${base}-${i}`
  return c
}

/** Aplica una sugerencia aprobada (dentro de una transacción). */
export async function aplicarSugerencia(tx: Prisma.TransactionClient, sugerenciaId: string, responsable: string) {
  const s = await tx.sugerencia.findUniqueOrThrow({ where: { id: sugerenciaId }, include: { revisiones: true } })
  const c = s.contenido as Record<string, string | null>
  const votantes = s.revisiones.filter((r) => r.versionSugerencia === s.version).map((r) => ({ userId: r.userId, decision: r.decision }))
  let fichaId = s.fichaId
  let tocaPublico = false

  if (s.elemento === "EJEMPLO") {
    // Ejemplos: se validan (o se cambian) sin tocar las fichas.
    await aplicarSugerenciaEjemplo(tx, s.elementoId!, s.contenido as Record<string, unknown>)
    await tx.sugerencia.update({ where: { id: s.id }, data: { estado: "APROBADA" } })
    const otras = await tx.sugerencia.findMany({ where: { id: { not: s.id }, estado: "ABIERTA", elemento: "EJEMPLO", elementoId: s.elementoId }, select: { id: true } })
    if (otras.length) await tx.sugerencia.updateMany({ where: { id: { in: otras.map((o) => o.id) } }, data: { estado: "SUPERADA" } })
    return
  }
  if (s.tipo === "CAMBIAR") {
    const campo = c.campo as Campo
    const valor = c.valor
    if (s.elemento === "ESCRITURA") {
      const e = await tx.escritura.findUniqueOrThrow({ where: { id: s.elementoId! } })
      fichaId = e.fichaId
      await tx.escritura.update({
        where: { id: e.id },
        data: { forma: valor!, formaBusqueda: claveBusqueda(valor!), estado: "VALIDADO" },
      })
      if (valor !== e.forma) await actualizarEjemplosSeguro(tx, { fichaId: e.fichaId, territorioId: e.territorioId, antes: e.forma, despues: valor! })
      if (e.principal && valor !== e.forma) {
        const w = await tx.dictionaryWord.findUnique({ where: { id: e.fichaId }, select: { nasaYuwe: true } })
        if (w) {
          await tx.dictionaryWord.update({ where: { id: e.fichaId }, data: { nasaYuwe: valor! } })
          await AUDIT(tx, e.fichaId, s.autorId, { nasaYuwe: { from: w.nasaYuwe, to: valor }, responsable, sugerencia: s.id })
          tocaPublico = true
        }
      }
    } else if (s.elemento === "GLOSA") {
      const g = await tx.glosa.findUniqueOrThrow({ where: { id: s.elementoId! } })
      fichaId = g.fichaId
      await tx.glosa.update({ where: { id: g.id }, data: { texto: valor!, textoBusqueda: claveBusqueda(valor!), estado: "VALIDADO" } })
      if (g.principal && valor !== g.texto) {
        const w = await tx.dictionaryWord.findUnique({ where: { id: g.fichaId }, select: { spanish: true } })
        if (w) {
          await tx.dictionaryWord.update({ where: { id: g.fichaId }, data: { spanish: valor! } })
          await AUDIT(tx, g.fichaId, s.autorId, { spanish: { from: w.spanish, to: valor }, responsable, sugerencia: s.id })
          tocaPublico = true
        }
      }
    } else {
      fichaId = s.elementoId!
      if (campo === "categoriaId") {
        await tx.ficha.update({ where: { id: fichaId }, data: { categoriaId: valor } })
        const w = await tx.dictionaryWord.findUnique({ where: { id: fichaId }, select: { category: true } })
        if (w && w.category !== valor) {
          await tx.dictionaryWord.update({ where: { id: fichaId }, data: { category: valor } })
          await AUDIT(tx, fichaId, s.autorId, { category: { from: w.category, to: valor }, responsable, sugerencia: s.id })
          tocaPublico = true
        }
      } else {
        await tx.ficha.update({ where: { id: fichaId }, data: { notaCultural: valor } })
        const w = await tx.dictionaryWord.findUnique({ where: { id: fichaId }, select: { culturalContext: true } })
        if (w && w.culturalContext !== valor) {
          await tx.dictionaryWord.update({ where: { id: fichaId }, data: { culturalContext: valor } })
          await AUDIT(tx, fichaId, s.autorId, { culturalContext: { from: w.culturalContext, to: valor }, responsable, sugerencia: s.id })
          tocaPublico = true
        }
      }
    }
    await registrarVersion(tx, fichaId!, { cambio: "sugerencia", campo, antes: c.antes, despues: valor, votantes, responsable }, s.id)
  } else if (s.tipo === "CREAR" && s.elemento === "ESCRITURA") {
    // Forma de escribir la ficha en otro territorio (no cambia la principal).
    const forma = normalizaForma(c.forma!)
    const n = (await tx.escritura.count()) + 1
    const nueva = await tx.escritura.create({
      data: {
        codigo: await codigoEscrituraLibre(tx, `F-${String(n).padStart(5, "0")}`),
        fichaId: s.fichaId!,
        forma,
        formaBusqueda: claveBusqueda(forma),
        territorioId: s.territorioId,
        alfabeto: alfabetoDe(forma, s.territorioId),
        origen: "COMUNIDAD",
        estado: "VALIDADO",
        principal: false,
        creadoPor: s.autorId,
      },
    })
    await tx.sugerencia.update({ where: { id: s.id }, data: { elementoId: nueva.id } })
    await registrarVersion(
      tx,
      s.fichaId!,
      { cambio: "sugerencia", campo: "escritura de territorio", antes: null, despues: `${forma} (${c.territorio ?? s.territorioId})`, votantes, responsable },
      s.id
    )
  } else if (s.tipo === "CREAR") {
    const word = await tx.dictionaryWord.create({
      data: {
        spanish: c.spanish!,
        nasaYuwe: c.nasaYuwe!,
        category: c.categoriaId ?? null,
        culturalContext: c.notaCultural ?? null,
        status: "PUBLISHED",
      },
    })
    await tx.auditLog.create({
      data: {
        action: "CREATE",
        entity: "DictionaryWord",
        entityId: word.id,
        changes: JSON.stringify({ created: { spanish: word.spanish, nasaYuwe: word.nasaYuwe }, responsable, sugerencia: s.id }),
        userId: s.autorId,
        wordId: word.id,
      },
    })
    let n = (await tx.ficha.count()) + 1
    let codigo = `C-${String(n).padStart(5, "0")}`
    while (await tx.ficha.findUnique({ where: { codigo }, select: { id: true } })) codigo = `C-${String(++n).padStart(5, "0")}`
    fichaId = word.id
    await tx.ficha.create({
      data: {
        id: word.id,
        codigo,
        slug: `${slugify(c.nasaYuwe!) || "ficha"}-${codigo.toLowerCase().replace("-", "")}`,
        categoriaId: c.categoriaId ?? null,
        notaCultural: c.notaCultural ?? null,
        estado: "VALIDADO",
        creadoPor: s.autorId,
      },
    })
    await tx.glosa.create({
      data: { fichaId, texto: c.spanish!, textoBusqueda: claveBusqueda(c.spanish!), principal: true, estado: "VALIDADO", creadoPor: s.autorId },
    })
    await tx.escritura.create({
      data: {
        codigo: await codigoEscrituraLibre(tx, `F-${codigo.slice(2)}`),
        fichaId,
        forma: c.nasaYuwe!,
        formaBusqueda: claveBusqueda(c.nasaYuwe!),
        territorioId: s.territorioId,
        origen: "COMUNIDAD",
        estado: "VALIDADO",
        principal: true,
        creadoPor: s.autorId,
      },
    })
    await tx.sugerencia.update({ where: { id: s.id }, data: { fichaId, elementoId: fichaId } })
    await registrarVersion(tx, fichaId, { cambio: "creacion", ficha: c, votantes, responsable }, s.id)
    tocaPublico = true
  } else if (s.tipo === "RETIRAR") {
    const r = await retirarFicha(tx, {
      fichaId: s.elementoId!,
      conservarId: c.conservarId,
      motivo: c.motivo!,
      autorId: s.autorId,
      responsable,
    })
    tocaPublico = r.tocaPublico
    await registrarVersion(tx, s.elementoId!, { cambio: "retiro", motivo: c.motivo, conservarId: c.conservarId, votantes, responsable }, s.id)
  }

  await tx.sugerencia.update({ where: { id: s.id }, data: { estado: "APROBADA" } })
  // Otras sugerencias abiertas sobre lo mismo quedan superadas (no se borran).
  if (s.elementoId) {
    const otras = await tx.sugerencia.findMany({
      where: { id: { not: s.id }, estado: "ABIERTA", elemento: s.elemento, elementoId: s.elementoId },
      select: { id: true, contenido: true },
    })
    const ids = otras
      .filter((o) => s.tipo !== "CAMBIAR" || (o.contenido as Record<string, unknown>).campo === c.campo)
      .map((o) => o.id)
    if (ids.length) await tx.sugerencia.updateMany({ where: { id: { in: ids } }, data: { estado: "SUPERADA" } })
  }
  if (fichaId) await regenerarPublicada(tx, fichaId)
  if (c.conservarId) await regenerarPublicada(tx, c.conservarId)
  if (tocaPublico) await bumpContentVersion(tx)
}

/** El autor corrige su sugerencia: sube la versión y los votos anteriores dejan de contar. */
export async function editarSugerencia(db: Db, id: string, autorId: string, cambios: Record<string, unknown>) {
  const s = await db.sugerencia.findUnique({ where: { id } })
  if (!s) throw new ErrorSugerencia("La sugerencia no existe", 404)
  if (s.autorId !== autorId) throw new ErrorSugerencia("Solo el autor puede corregir su sugerencia", 403)
  if (s.estado !== "ABIERTA" && s.estado !== "CAMBIOS_PEDIDOS") throw new ErrorSugerencia("Ya no se puede corregir", 409)
  const contenido = { ...(s.contenido as Record<string, unknown>) }
  for (const k of ["valor", "spanish", "nasaYuwe", "motivo", "comentario", "categoriaId", "notaCultural", "forma"]) {
    if (k in cambios) contenido[k] = typeof cambios[k] === "string" ? (cambios[k] as string).trim() : cambios[k]
  }
  if (s.tipo === "RETIRAR" && !String(contenido.motivo ?? "").trim()) throw new ErrorSugerencia("Retirar exige motivo")
  return db.sugerencia.update({
    where: { id },
    data: { contenido: contenido as Prisma.InputJsonValue, version: { increment: 1 }, estado: "ABIERTA" },
  })
}

export async function retirarPropia(db: Db, id: string, autorId: string) {
  const s = await db.sugerencia.findUnique({ where: { id } })
  if (!s) throw new ErrorSugerencia("La sugerencia no existe", 404)
  if (s.autorId !== autorId) throw new ErrorSugerencia("Solo el autor puede retirarla", 403)
  if (s.estado !== "ABIERTA" && s.estado !== "CAMBIOS_PEDIDOS") throw new ErrorSugerencia("Ya no se puede retirar", 409)
  return db.sugerencia.update({ where: { id }, data: { estado: "RETIRADA_AUTOR" } })
}

/**
 * ¿Puede proponer cambios? Solo quienes se ofrecieron como colaboradores
 * (o son representantes), y el equipo (editor/admin).
 */
export async function puedeSugerir(db: Tx, user: { id: string; role?: string | null }, ahora = new Date()) {
  if (user.role === "editor" || user.role === "admin") return true
  const m = await db.miembroTerritorio.findFirst({
    where: { userId: user.id, desde: { lte: ahora }, OR: [{ hasta: null }, { hasta: { gt: ahora } }] },
    select: { id: true },
  })
  return !!m
}
