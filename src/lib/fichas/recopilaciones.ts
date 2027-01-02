/**
 * Recopilaciones ocultas: palabras de otros diccionarios y aplicaciones que el
 * equipo revisa antes de llevarlas a una ficha. Nada de aquí es público.
 */
import type { PrismaClient } from "@prisma/client"
import { normalizarCategoria } from "@/lib/categorias"
import { bumpContentVersion } from "@/lib/content-version"
import { claveBusqueda, normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import { claveEstricta, indiceParaComparar, type Resultado } from "./comparar-recopilacion"
import { agregarEscritura, preferirKweeZij } from "./editar-escrituras"
import { sincronizarSeguro } from "./sincronizar"
import { ErrorSugerencia } from "./sugerencias"

/** Propuestas para Kwẽe Zi'j sacadas de las otras dos: se corrigen y se aprueban una por una. */
export const PROPUESTAS = "propuestas-wila"
export const RECOPILACIONES = [
  { id: PROPUESTAS, nombre: "Fichas propuestas para Kwẽe Zi'j", territorioId: "wila" },
  { id: "kwesx-yuwe", nombre: "App Kwe'sx Yuwe (Llano Buco, 2020)", territorioId: "llanobuco" },
  { id: "tierradentro-2005", nombre: "Diccionario Nasa Yuwe – Castellano (Tierradentro, 2005)", territorioId: "tierradentro" },
] as const
export const DECISIONES = ["VARIANTE", "FICHA", "CORREGIR", "NO", "PREGUNTAR"] as const
export const MAX_FILAS = 500

const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) || null : null)
/** Solo enlaces a una página: nunca javascript: ni datos. */
const enlace = (v: unknown) => {
  const t = texto(v, 500)
  return t && /^https:\/\//i.test(t) ? t : null
}

export type FilaRecopilada = ReturnType<typeof leerFilas>[number]
export function leerFilas(x: unknown) {
  if (!Array.isArray(x)) return []
  return x.slice(0, MAX_FILAS).flatMap((v) => {
    const f = (v ?? {}) as Record<string, unknown>
    const forma = normalizaForma(texto(f.forma, 191) ?? "")
    const numero = Number(f.numero)
    if (!forma || !Number.isInteger(numero) || numero < 1) return []
    return [
      {
        numero,
        forma,
        espanol: texto(f.espanol, 500) ?? "",
        tema: texto(f.tema, 80),
        ejemplo: texto(f.ejemplo, 2000),
        referencia: texto(f.referencia, 191),
        audioUrl: enlace(f.audioUrl),
        fotoUrl: enlace(f.fotoUrl),
        dudosa: f.dudosa === true,
        categoria: normalizarCategoria(f.categoria),
        otraForma: normalizaForma(texto(f.otraForma, 191) ?? "") || null,
        fichaDestino: texto(f.fichaDestino, 64),
      },
    ]
  })
}

/** Guarda o corrige las filas; nunca toca la decisión ni la nota de quien ya revisó, ni una propuesta que alguien ya trabajó. */
export async function guardarFilas(db: PrismaClient, recopilacion: string, x: unknown) {
  const r = RECOPILACIONES.find((y) => y.id === recopilacion)
  if (!r) return null
  const trabajadas =
    recopilacion === PROPUESTAS
      ? new Set((await db.entradaRecopilada.findMany({ where: { recopilacion, revisadaPor: { not: null } }, select: { numero: true } })).map((e: { numero: number }) => e.numero))
      : new Set<number>()
  const filas = leerFilas(x).filter((f) => !trabajadas.has(f.numero))
  await db.$transaction(
    filas.map((f) =>
      db.entradaRecopilada.upsert({
        where: { recopilacion_numero: { recopilacion, numero: f.numero } },
        create: { ...f, recopilacion, territorioId: r.territorioId },
        update: f,
      })
    )
  )
  return filas.length
}

export async function listarRecopilacion(db: PrismaClient, recopilacion: string) {
  const VISIBLE = ["VALIDADO", "SEGUN_FUENTE"] as ("VALIDADO" | "SEGUN_FUENTE")[]
  const [entradas, fichas, terrs] = await Promise.all([
    db.entradaRecopilada.findMany({ where: { recopilacion }, orderBy: { numero: "asc" } }),
    db.ficha.findMany({
      where: { eliminadoEn: null, estado: { in: VISIBLE } },
      select: {
        id: true,
        glosas: { where: { eliminadoEn: null, estado: { in: VISIBLE } }, orderBy: { principal: "desc" }, select: { texto: true } },
        escrituras: { where: { eliminadoEn: null, estado: { in: VISIBLE } }, select: { forma: true, territorioId: true } },
      },
    }),
    db.territorio.findMany({ select: { id: true, corto: true } }),
  ])
  const comparar = indiceParaComparar(fichas.map((f) => ({ id: f.id, espanol: f.glosas.map((g) => g.texto), formas: f.escrituras })))
  const de = new Map(fichas.map((f) => [f.id, f]))
  const nombre = new Map(terrs.map((t) => [t.id, t.corto]))
  return entradas.map((e) => {
    const c: { resultado: Resultado; fichas: string[] } = comparar(e)
    return {
      id: e.id,
      numero: e.numero,
      tema: e.tema,
      forma: e.forma,
      espanol: e.espanol,
      ejemplo: e.ejemplo,
      referencia: e.referencia,
      audioUrl: e.audioUrl,
      fotoUrl: e.fotoUrl,
      dudosa: e.dudosa,
      decision: e.decision,
      nota: e.nota,
      categoria: e.categoria,
      otraForma: e.otraForma,
      fichaDestino: e.fichaDestino,
      fichaId: e.fichaId,
      resultado: c.resultado,
      fichas: c.fichas.map((id) => ({
        id,
        espanol: de.get(id)!.glosas[0]?.texto ?? "",
        formas: de.get(id)!.escrituras.map((x) => ({ forma: x.forma, territorio: nombre.get(x.territorioId ?? "") ?? "" })),
      })),
    }
  })
}
export type EntradaVista = Awaited<ReturnType<typeof listarRecopilacion>>[number]

/** Corrige una propuesta antes de aprobarla. Las otras recopilaciones quedan como están en su fuente. */
export function cambiosDePropuesta(b: Record<string, unknown>) {
  const out: { forma?: string; espanol?: string; categoria?: string | null; fotoUrl?: string | null } = {}
  if ("forma" in b) {
    const f = normalizaForma(texto(b.forma, 191) ?? "")
    if (!f) throw new ErrorSugerencia("La forma no puede quedar vacía")
    out.forma = f
  }
  if ("espanol" in b) {
    const e = texto(b.espanol, 190)
    if (!e) throw new ErrorSugerencia("El español no puede quedar vacío")
    out.espanol = e
  }
  if ("categoria" in b) out.categoria = normalizarCategoria(b.categoria)
  if ("fotoUrl" in b) {
    const f = enlace(b.fotoUrl)
    if (b.fotoUrl && !f) throw new ErrorSugerencia("El dibujo no es válido")
    out.fotoUrl = f
  }
  return out
}

/**
 * Aprueba una propuesta: crea la ficha de Kwẽe Zi'j, o agrega la forma a la
 * ficha que ya existe y no la tenía. Queda como Recopilación PIIYAAK, sin
 * validar; la aprobación de la comunidad es aparte.
 */
export async function aprobarPropuesta(db: PrismaClient, id: string, u: { id: string; nombre: string }) {
  const e = await db.entradaRecopilada.findUnique({ where: { id } })
  if (!e || e.recopilacion !== PROPUESTAS) throw new ErrorSugerencia("No existe esa propuesta", 404)
  if (e.fichaId) return { fichaId: e.fichaId as string, creada: false }
  const destino = e.fichaDestino ? await db.dictionaryWord.findUnique({ where: { id: e.fichaDestino }, select: { id: true, status: true, illustrationUrl: true } }) : null
  // La misma forma con el mismo español ya está en Wila: no se repite.
  const iguales = await db.escritura.findMany({
    where: { territorioId: "wila", formaBusqueda: claveBusqueda(e.forma), eliminadoEn: null, estado: { in: ["VALIDADO", "SEGUN_FUENTE"] } },
    select: { forma: true, fichaId: true, ficha: { select: { glosas: { where: { eliminadoEn: null }, select: { texto: true } } } } },
  })
  const es = claveBusqueda(e.espanol)
  const repetida = iguales.find((x: { forma: string; ficha: { glosas: { texto: string }[] } }) => claveEstricta(x.forma) === claveEstricta(e.forma) && x.ficha.glosas.some((g) => claveBusqueda(g.texto) === es))
  if (repetida) throw new ErrorSugerencia("Esa palabra ya tiene ficha en Kwẽe Zi'j", 409)
  // Se aparta primero: dos clics seguidos no crean dos fichas.
  const tomada = await db.entradaRecopilada.updateMany({ where: { id, fichaId: null, OR: [{ decision: null }, { decision: { not: "APROBANDO" } }] }, data: { decision: "APROBANDO", revisadaPor: u.id } })
  if (!tomada.count) throw new ErrorSugerencia("Ya se está aprobando", 409)
  try {
    let fichaId: string
    if (destino && destino.status === "PUBLISHED") {
      fichaId = destino.id
      const nueva = await agregarEscritura(db, fichaId, { forma: e.forma, territorioId: "wila" }, u.nombre)
      await preferirKweeZij(db, nueva.id, u.nombre, u.id)
      // El dibujo de la propuesta solo entra si la ficha no tenía uno.
      if (e.fotoUrl && !destino.illustrationUrl) {
        await db.$transaction(async (tx) => {
          await tx.dictionaryWord.update({ where: { id: fichaId }, data: { illustrationUrl: e.fotoUrl } })
          await tx.auditLog.create({
            data: { action: "UPDATE", entity: "DictionaryWord", entityId: fichaId, userId: u.id, wordId: fichaId, changes: JSON.stringify({ illustrationUrl: { from: null, to: e.fotoUrl }, propuesta: e.numero }) },
          })
          await bumpContentVersion(tx)
        })
        await sincronizarSeguro(db, [fichaId], u.nombre)
      }
    } else {
      const w = await db.$transaction(async (tx) => {
        const w = await tx.dictionaryWord.create({ data: { spanish: e.espanol, nasaYuwe: e.forma, category: e.categoria, illustrationUrl: e.fotoUrl, status: "PUBLISHED" } })
        await tx.auditLog.create({
          data: { action: "CREATE", entity: "DictionaryWord", entityId: w.id, userId: u.id, wordId: w.id, changes: JSON.stringify({ spanish: w.spanish, nasaYuwe: w.nasaYuwe, category: w.category, propuesta: e.numero, responsable: u.nombre }) },
        })
        await bumpContentVersion(tx)
        return w
      })
      fichaId = w.id
      await sincronizarSeguro(db, [fichaId], u.nombre)
    }
    await db.entradaRecopilada.update({ where: { id }, data: { fichaId, decision: "FICHA" } })
    return { fichaId, creada: true }
  } catch (x) {
    await db.entradaRecopilada.updateMany({ where: { id, fichaId: null }, data: { decision: null } })
    throw x
  }
}
