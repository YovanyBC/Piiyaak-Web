/**
 * Recopilación de libros y cartillas (S02): carga las formas de un
 * territorio para mostrarlas «según la fuente» mientras la comunidad valida.
 * No toca la escritura principal ni las de otros territorios; si el
 * territorio ya tiene escritura para esa ficha, la línea se salta.
 *
 * Formato, una palabra por línea:  español ; forma en Nasa Yuwe ; referencia
 *   ej.  perro ; Alku ; Cartilla Nasa Yuwe 1, pág. 12
 */
import type { Prisma, PrismaClient } from "@prisma/client"
import { claveBusqueda, normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import { alfabetoDe } from "./clasificacion"
import { regenerarPublicada } from "./publicada-db"
import { registrarVersion } from "./retirar"

export type LineaRecopilada = {
  linea: number
  spanish: string
  forma: string
  referencia: string | null
  estado: "NUEVA" | "YA_TIENE" | "SIN_FICHA" | "AMBIGUA" | "INVALIDA"
  fichaId?: string
  detalle?: string
}

export function leerLineas(texto: string) {
  return texto
    .split(/\r?\n/)
    .map((l, i) => ({ l: l.trim(), i: i + 1 }))
    .filter(({ l }) => l && !l.startsWith("#"))
    .slice(0, 500)
    .map(({ l, i }) => {
      const [spanish = "", forma = "", ...resto] = l.split(/[;\t|]/).map((x) => x.trim())
      return { linea: i, spanish, forma: forma ? normalizaForma(forma) : "", referencia: resto.join(" ").trim() || null }
    })
}

export async function planificarRecopilacion(db: PrismaClient, territorioId: string, texto: string): Promise<LineaRecopilada[]> {
  const lineas = leerLineas(texto)
  const claves = [...new Set(lineas.map((l) => claveBusqueda(l.spanish)).filter(Boolean))]
  const glosas = claves.length
    ? await db.glosa.findMany({
        where: { textoBusqueda: { in: claves }, eliminadoEn: null, estado: { in: ["VALIDADO", "SEGUN_FUENTE"] }, ficha: { estado: { in: ["VALIDADO", "SEGUN_FUENTE"] } } },
        select: { fichaId: true, textoBusqueda: true },
      })
    : []
  const porClave = new Map<string, Set<string>>()
  for (const g of glosas) porClave.set(g.textoBusqueda, (porClave.get(g.textoBusqueda) ?? new Set()).add(g.fichaId))
  const fichas = [...new Set(glosas.map((g) => g.fichaId))]
  const yaTienen = new Set(
    (
      await db.escritura.findMany({
        where: { fichaId: { in: fichas }, territorioId, eliminadoEn: null, estado: { not: "RETIRADO" } },
        select: { fichaId: true },
      })
    ).map((e) => e.fichaId)
  )
  const vistas = new Set<string>()
  return lineas.map((l): LineaRecopilada => {
    if (!l.spanish || !l.forma) return { ...l, estado: "INVALIDA", detalle: "Falta el español o la forma" }
    const ids = [...(porClave.get(claveBusqueda(l.spanish)) ?? [])]
    if (ids.length === 0) return { ...l, estado: "SIN_FICHA", detalle: "No hay una ficha con ese español" }
    if (ids.length > 1) return { ...l, estado: "AMBIGUA", detalle: `${ids.length} fichas tienen ese español` }
    const fichaId = ids[0]!
    if (yaTienen.has(fichaId) || vistas.has(fichaId)) return { ...l, estado: "YA_TIENE", fichaId, detalle: "Ya tiene escritura de este territorio" }
    vistas.add(fichaId)
    return { ...l, estado: "NUEVA", fichaId }
  })
}

export async function aplicarRecopilacion(
  db: PrismaClient,
  p: { territorioId: string; fuenteId: string; texto: string; userId: string; responsable: string }
) {
  const plan = await planificarRecopilacion(db, p.territorioId, p.texto)
  const nuevas = plan.filter((l) => l.estado === "NUEVA")
  let n = await db.escritura.count()
  for (const l of nuevas) {
    await db.$transaction(async (tx) => {
      let codigo = `F-${String(++n).padStart(5, "0")}`
      while (await tx.escritura.findUnique({ where: { codigo }, select: { id: true } })) codigo = `F-${String(++n).padStart(5, "0")}`
      await tx.escritura.create({
        data: {
          codigo,
          fichaId: l.fichaId!,
          forma: l.forma,
          formaBusqueda: claveBusqueda(l.forma),
          territorioId: p.territorioId,
          alfabeto: alfabetoDe(l.forma, p.territorioId),
          rasgos: (l.referencia ? { referencia: l.referencia } : undefined) as Prisma.InputJsonValue | undefined,
          fuenteId: p.fuenteId,
          origen: "FUENTE",
          estado: "SEGUN_FUENTE",
          principal: false,
          creadoPor: p.userId,
        },
      })
      await registrarVersion(tx, l.fichaId!, {
        cambio: "recopilacion",
        campo: "escritura de territorio",
        antes: null,
        despues: `${l.forma} (${p.territorioId})`,
        referencia: l.referencia,
        responsable: p.responsable,
      })
      await regenerarPublicada(tx, l.fichaId!)
    })
  }
  return { plan, agregadas: nuevas.length }
}
