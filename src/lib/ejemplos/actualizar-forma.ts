/**
 * Los ejemplos siguen a su ficha: si cambia la escritura (Theg → Thẽg), sus
 * ejemplos de ese territorio cambian con ella (Theguçth → Thẽguçth).
 * Solo se toca la raíz enlazada a la ficha; los sufijos quedan igual.
 */
import type { Prisma, PrismaClient } from "@prisma/client"
import { norm, raizEquivalente, type Segmento } from "./segmentar"

type Db = PrismaClient | Prisma.TransactionClient

const listaSegs = (x: unknown) => (Array.isArray(x) ? (x as Segmento[]) : null)
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** Cambia en la frase la n-ésima aparición de cada palabra, sin tocar signos ni espacios. */
function reemplazar(frase: string, cambios: { antes: string; despues: string }[]): string {
  let desde = 0
  let out = frase
  for (const c of cambios) {
    const i = out.indexOf(c.antes, desde)
    if (i < 0) continue
    out = out.slice(0, i) + c.despues + out.slice(i + c.antes.length)
    desde = i + c.despues.length
  }
  return out
}

/** Pieza con la raíz nueva, o null si no usa la forma anterior. */
export function piezaConForma(
  p: { texto: string; fichaId: string | null; segmentos: unknown },
  fichaId: string,
  antes: string[],
  despues: string
): { texto: string; segmentos: Segmento[] | null; raizAntes: string; raizDespues: string } | null {
  const segs = listaSegs(p.segmentos)
  if (!segs) {
    if (p.fichaId !== fichaId) return null
    const t = raizEquivalente(p.texto, antes, despues)
    return t && t !== p.texto ? { texto: t, segmentos: null, raizAntes: p.texto, raizDespues: t } : null
  }
  const i = segs.findIndex((s) => s.tipo === "raiz" && (s.fichaId ?? p.fichaId) === fichaId)
  if (i < 0) return null
  const t = raizEquivalente(segs[i]!.texto, antes, despues)
  if (!t || t === segs[i]!.texto) return null
  const nuevos = segs.map((s, j) => (j === i ? { ...s, texto: t } : s))
  return { texto: nuevos.map((s) => s.texto).join(""), segmentos: nuevos, raizAntes: segs[i]!.texto, raizDespues: t }
}

/** Actualiza los ejemplos del territorio que usan la forma anterior de la ficha. Devuelve cuántos cambió. */
export async function actualizarEjemplosDeForma(
  db: Db,
  c: { fichaId: string; territorioId: string | null; antes: string; despues: string }
): Promise<number> {
  if (!c.territorioId || norm(c.antes) === norm(c.despues)) return 0
  // Si la ficha tenía dos formas en un campo («Pa'j, kũh»), vale cualquiera de las dos.
  const antes = c.antes.split(",").map((x) => x.trim()).filter(Boolean)
  // Una forma que sigue vigente (se separaron) no se cambia en los ejemplos.
  const vigentes = await db.escritura.findMany({
    where: { fichaId: c.fichaId, territorioId: c.territorioId, eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] } },
    select: { forma: true },
  })
  const siguen = new Set(vigentes.map((v) => norm(v.forma)))
  const viejas = antes.filter((a) => !siguen.has(norm(a)))
  if (!viejas.length || /,/.test(c.despues)) return 0
  const ejemplos = await db.ejemplo.findMany({
    where: { eliminadoEn: null, territorioId: c.territorioId, piezas: { some: { fichaId: c.fichaId } } },
    select: { id: true, lenta: true, rapida: true, estado: true, piezas: { orderBy: { orden: "asc" }, select: { orden: true, texto: true, fichaId: true, segmentos: true } } },
  })
  let n = 0
  for (const e of ejemplos) {
    const cambios: { antes: string; despues: string }[] = []
    const raices: { antes: string; despues: string }[] = []
    for (const p of e.piezas) {
      const r = piezaConForma(p, c.fichaId, viejas, c.despues)
      if (!r) continue
      cambios.push({ antes: p.texto, despues: r.texto })
      raices.push({ antes: r.raizAntes, despues: r.raizDespues })
      await db.piezaFrase.updateMany({ where: { ejemploId: e.id, orden: p.orden }, data: { texto: r.texto, ...(r.segmentos ? { segmentos: r.segmentos as unknown as Prisma.InputJsonValue } : {}) } })
    }
    if (!cambios.length) continue
    // Las piezas salen de la forma hablada si la hay; la separada lleva la raíz suelta.
    const lenta = e.rapida
      ? raices.reduce((t, r) => t.replace(new RegExp(`(^|[^\\p{L}'])${escapar(r.antes)}`, "u"), `$1${r.despues}`), e.lenta)
      : reemplazar(e.lenta, cambios)
    await db.ejemplo.update({
      where: { id: e.id },
      data: {
        lenta,
        ...(e.rapida ? { rapida: reemplazar(e.rapida, cambios) } : {}),
        // Igual que la escritura: si estaba validado y cambia, hay que volver a validarlo.
        ...(e.estado === "VALIDADO" ? { estado: "SEGUN_FUENTE" as const } : {}),
      },
    })
    n++
  }
  return n
}

/** Para enlazarlo a los cambios del panel: nunca hace fallar la operación. */
export async function actualizarEjemplosSeguro(db: Db, c: Parameters<typeof actualizarEjemplosDeForma>[1]): Promise<number> {
  try {
    return await actualizarEjemplosDeForma(db, c)
  } catch (e) {
    console.error("[ejemplos] actualizar por cambio de forma", c.fichaId, e)
    return 0
  }
}

const base = (s: string) => norm(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "")

/**
 * Ejemplos cuya raíz ya no es ninguna forma vigente de su ficha, pero sí la
 * misma sin contar tildes y nasales (Theg / Thẽg). Lo demás se deja para revisar a mano.
 */
export async function ejemplosDesactualizados(db: Db) {
  const ejemplos = await db.ejemplo.findMany({
    where: { eliminadoEn: null, estado: { not: "RETIRADO" }, territorioId: { not: null } },
    select: { id: true, lenta: true, rapida: true, territorioId: true, piezas: { select: { texto: true, fichaId: true, segmentos: true } } },
  })
  const ids = [...new Set(ejemplos.flatMap((e) => e.piezas.map((p) => p.fichaId).filter((x): x is string => !!x)))]
  const esc = await db.escritura.findMany({
    where: { fichaId: { in: ids }, eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] } },
    orderBy: [{ principal: "desc" }, { creadoEn: "asc" }],
    select: { fichaId: true, territorioId: true, forma: true },
  })
  const out = new Map<string, { fichaId: string; territorioId: string; antes: string; despues: string; ejemplos: string[] }>()
  for (const e of ejemplos)
    for (const p of e.piezas) {
      if (!p.fichaId) continue
      const formas = esc.filter((x) => x.fichaId === p.fichaId && x.territorioId === e.territorioId).map((x) => x.forma)
      const raiz = listaSegs(p.segmentos)?.find((s) => s.tipo === "raiz")?.texto ?? p.texto
      if (!formas.length || formas.some((f) => raizEquivalente(raiz, [f], f))) continue
      const despues = formas.find((f) => base(f) === base(raiz))
      if (!despues) continue
      const k = `${p.fichaId}|${e.territorioId}|${norm(raiz)}`
      const x = out.get(k) ?? { fichaId: p.fichaId, territorioId: e.territorioId!, antes: raiz, despues, ejemplos: [] }
      x.ejemplos.push(e.rapida ?? e.lenta)
      out.set(k, x)
    }
  return [...out.values()]
}
