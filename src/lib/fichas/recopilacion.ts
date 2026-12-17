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

export type Candidata = { fichaId: string; nasaYuwe: string; spanish: string; motivo: string }

/** «Jigra, morral, mochila» → claves de cada parte y de la frase completa. */
export function partesClave(texto: string): string[] {
  const partes = [texto, ...texto.split(/[,;/]| o /)].map((x) => claveBusqueda(x.trim())).filter((x) => x.length >= 2)
  return [...new Set(partes)]
}

const VISIBLE = ["VALIDADO", "SEGUN_FUENTE"] as ("VALIDADO" | "SEGUN_FUENTE")[]

export async function planificarRecopilacion(
  db: PrismaClient,
  territorioId: string,
  texto: string,
  asignaciones: Record<number, string> = {}
): Promise<(LineaRecopilada & { candidatas: Candidata[] })[]> {
  const lineas = leerLineas(texto)
  const todasPartes = [...new Set(lineas.flatMap((l) => partesClave(l.spanish)))]
  const formas = [...new Set(lineas.map((l) => claveBusqueda(l.forma)).filter(Boolean))]
  const [glosas, escrituras] = await Promise.all([
    todasPartes.length
      ? db.glosa.findMany({
          where: {
            eliminadoEn: null,
            estado: { in: VISIBLE },
            ficha: { estado: { in: VISIBLE } },
            OR: todasPartes.slice(0, 400).map((k) => ({ textoBusqueda: { contains: k } })),
          },
          select: { fichaId: true, texto: true },
          take: 2000,
        })
      : [],
    formas.length
      ? db.escritura.findMany({
          where: { formaBusqueda: { in: formas }, eliminadoEn: null, estado: { in: VISIBLE }, ficha: { estado: { in: VISIBLE } } },
          select: { fichaId: true, formaBusqueda: true },
        })
      : [],
  ])
  const fichaIds = [...new Set([...glosas.map((g) => g.fichaId), ...escrituras.map((e) => e.fichaId), ...Object.values(asignaciones)])]
  const [words, yaTienenRows] = await Promise.all([
    db.dictionaryWord.findMany({ where: { id: { in: fichaIds } }, select: { id: true, spanish: true, nasaYuwe: true } }),
    db.escritura.findMany({
      where: { fichaId: { in: fichaIds }, territorioId, eliminadoEn: null, estado: { not: "RETIRADO" } },
      select: { fichaId: true },
    }),
  ])
  const word = new Map(words.map((w) => [w.id, w]))
  const yaTienen = new Set(yaTienenRows.map((e) => e.fichaId))
  const glosaPartes = glosas.map((g) => ({ fichaId: g.fichaId, partes: new Set(partesClave(g.texto)), clave: claveBusqueda(g.texto) }))
  const vistas = new Set<string>()

  return lineas.map((l) => {
    const cand = new Map<string, string>()
    const fuertes = new Set<string>()
    const mias = partesClave(l.spanish)
    for (const g of glosaPartes) {
      if (mias.some((k) => g.partes.has(k))) {
        fuertes.add(g.fichaId)
        cand.set(g.fichaId, "mismo español")
      } else if (mias.some((k) => g.clave.includes(k))) {
        if (!cand.has(g.fichaId)) cand.set(g.fichaId, "español parecido")
      }
    }
    const fk = claveBusqueda(l.forma)
    for (const e of escrituras) if (e.formaBusqueda === fk && !cand.has(e.fichaId)) cand.set(e.fichaId, "misma escritura en otro territorio")
    const candidatas: Candidata[] = [...cand.entries()]
      .sort((a, b) => Number(fuertes.has(b[0])) - Number(fuertes.has(a[0])))
      .slice(0, 6)
      .map(([fichaId, motivo]) => ({ fichaId, motivo, nasaYuwe: word.get(fichaId)?.nasaYuwe ?? "", spanish: word.get(fichaId)?.spanish ?? "" }))

    if (!l.spanish || !l.forma) return { ...l, estado: "INVALIDA" as const, detalle: "Falta el español o la forma", candidatas }
    const elegida = asignaciones[l.linea]
    const fichaId = elegida ?? (fuertes.size === 1 ? [...fuertes][0] : undefined)
    if (!fichaId) {
      return fuertes.size > 1
        ? { ...l, estado: "AMBIGUA" as const, detalle: "Varias fichas: escoge cuál", candidatas }
        : { ...l, estado: "SIN_FICHA" as const, detalle: candidatas.length ? "Escoge la ficha" : "No hay ficha parecida", candidatas }
    }
    if (yaTienen.has(fichaId) || vistas.has(fichaId))
      return { ...l, estado: "YA_TIENE" as const, fichaId, detalle: "Ya tiene escritura de este territorio", candidatas }
    vistas.add(fichaId)
    return { ...l, estado: "NUEVA" as const, fichaId, candidatas }
  })
}

export async function aplicarRecopilacion(
  db: PrismaClient,
  p: { territorioId: string; fuenteId: string; texto: string; userId: string; responsable: string; asignaciones?: Record<number, string> }
) {
  const plan = await planificarRecopilacion(db, p.territorioId, p.texto, p.asignaciones)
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
