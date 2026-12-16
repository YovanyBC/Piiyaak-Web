import { NextResponse } from "next/server"
import type { Prisma } from "@prisma/client"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { bumpContentVersion } from "@/lib/content-version"
import {
  alfabetoDe,
  temaId,
  temasDelArbol,
  validarAjustes,
  type AjustesClasificacion,
} from "@/lib/fichas/clasificacion"

/**
 * POST /api/admin/fichas/clasificacion (solo admin)
 *
 * Ensayo por defecto (valida y resume). Con `?aplicar=1` aplica: categorías,
 * árbol de temas, alfabeto y retiro de duplicados (archivar, nunca borrar).
 * Cada ficha cambiada recibe una nueva Version con antes, después y motivo.
 */
export async function POST(req: Request) {
  const { session, error } = await requireRole("admin")
  if (error) return error
  const aplicar = new URL(req.url).searchParams.get("aplicar") === "1"
  const autorId = (session!.user as { id: string }).id
  const responsable = session!.user.name || session!.user.email

  try {
    const ajustes = (await req.json()) as AjustesClasificacion
    const fichas = await db.ficha.findMany({ select: { id: true, categoriaId: true, estado: true } })
    const categorias = await db.categoriaGramatical.findMany({ select: { id: true } })
    const v = validarAjustes(ajustes, fichas, categorias.map((c) => c.id))
    if (v.errores.length) return NextResponse.json({ modo: "ensayo", ...v }, { status: 400 })
    if (!aplicar) return NextResponse.json({ modo: "ensayo", ...v })

    const fichaPorId = new Map(fichas.map((f) => [f.id, f]))
    const cambios = new Map<string, { antes: Record<string, unknown>; despues: Record<string, unknown>; motivo: string[] }>()
    const anota = (id: string, campo: string, antes: unknown, despues: unknown, motivo: string) => {
      const c = cambios.get(id) ?? { antes: {}, despues: {}, motivo: [] }
      c.antes[campo] = antes
      c.despues[campo] = despues
      if (!c.motivo.includes(motivo)) c.motivo.push(motivo)
      cambios.set(id, c)
    }
    const resultado: Record<string, number> = {}
    let tocaPublico = false

    // 1) Categorías nuevas y reasignaciones (también en DictionaryWord, que es lo público hoy).
    if (ajustes.categoriasNuevas?.length) {
      const orden = categorias.length
      const r = await db.categoriaGramatical.createMany({
        data: ajustes.categoriasNuevas.map((c, i) => ({ ...c, orden: orden + i })),
        skipDuplicates: true,
      })
      resultado.categoriasCreadas = r.count
    }
    let catCambiadas = 0
    for (const c of ajustes.categorias ?? []) {
      const f = fichaPorId.get(c.fichaId)!
      if (f.categoriaId === c.categoriaId) continue
      await db.ficha.update({ where: { id: c.fichaId }, data: { categoriaId: c.categoriaId } })
      const w = await db.dictionaryWord.findUnique({ where: { id: c.fichaId }, select: { category: true } })
      if (w && w.category !== c.categoriaId) {
        await db.dictionaryWord.update({ where: { id: c.fichaId }, data: { category: c.categoriaId } })
        await db.auditLog.create({
          data: {
            action: "UPDATE",
            entity: "DictionaryWord",
            entityId: c.fichaId,
            changes: JSON.stringify({ category: { from: w.category, to: c.categoriaId }, responsable, motivo: "clasificación gramatical" }),
            userId: autorId,
            wordId: c.fichaId,
          },
        })
        tocaPublico = true
      }
      anota(c.fichaId, "categoriaId", f.categoriaId, c.categoriaId, "clasificación gramatical")
      catCambiadas++
    }
    resultado.categoriasAsignadas = catCambiadas

    // 2) Árbol de temas: reemplaza el árbol provisional de la migración.
    if (ajustes.temas) {
      const antes = await db.fichaTema.findMany({ select: { fichaId: true, temaId: true } })
      const antesPorFicha = new Map<string, string[]>()
      for (const t of antes) antesPorFicha.set(t.fichaId, [...(antesPorFicha.get(t.fichaId) ?? []), t.temaId])
      await db.fichaTema.deleteMany({})
      const filas = temasDelArbol(ajustes.temas.arbol)
      const nuevos = new Set(filas.map((t) => t.id))
      // Borra los temas viejos que no siguen en el árbol (hijos primero).
      const viejos = await db.tema.findMany({ select: { id: true, padreId: true } })
      const sobran = viejos.filter((t) => !nuevos.has(t.id))
      await db.tema.deleteMany({ where: { id: { in: sobran.filter((t) => t.padreId).map((t) => t.id) } } })
      await db.tema.deleteMany({ where: { id: { in: sobran.map((t) => t.id) } } })
      await db.tema.createMany({ data: filas.filter((t) => !t.padreId), skipDuplicates: true })
      await db.tema.createMany({ data: filas.filter((t) => t.padreId), skipDuplicates: true })
      const asign = ajustes.temas.asignaciones.map((a) => ({ fichaId: a.fichaId, temaId: temaId(a.ruta) }))
      const r = await db.fichaTema.createMany({ data: asign, skipDuplicates: true })
      for (const a of asign) anota(a.fichaId, "temas", antesPorFicha.get(a.fichaId) ?? [], [a.temaId], "clasificación temática")
      resultado.temas = filas.length
      resultado.asignacionesTema = r.count
      resultado.temasViejosBorrados = sobran.length
    }

    // 3) Alfabeto: en Wila la nasal va con tilde; la diéresis es de otros territorios.
    if (ajustes.recalcularAlfabeto) {
      const escrituras = await db.escritura.findMany({ select: { id: true, fichaId: true, forma: true, alfabeto: true, territorioId: true } })
      let n = 0
      for (const e of escrituras) {
        const nuevo = alfabetoDe(e.forma, e.territorioId)
        if (nuevo === e.alfabeto) continue
        await db.escritura.update({ where: { id: e.id }, data: { alfabeto: nuevo } })
        anota(e.fichaId, "alfabeto", e.alfabeto, nuevo, "en Wila la nasal va con tilde; la diéresis es de otros territorios")
        n++
      }
      resultado.alfabetoCorregido = n
    }

    // 4) Retirar duplicados: archivar (nunca borrar), mover favoritas e historial.
    let retiradas = 0
    for (const r of ajustes.retirar ?? []) {
      const f = fichaPorId.get(r.fichaId)!
      if (f.estado === "RETIRADO") continue
      const favs = await db.favorite.findMany({ where: { wordId: r.fichaId }, select: { id: true, userId: true } })
      for (const fav of favs) {
        const ya = await db.favorite.findFirst({ where: { userId: fav.userId, wordId: r.conservarId } })
        if (ya) await db.favorite.delete({ where: { id: fav.id } })
        else await db.favorite.update({ where: { id: fav.id }, data: { wordId: r.conservarId } })
      }
      const vistas = await db.viewHistory.findMany({ where: { wordId: r.fichaId }, select: { id: true, userId: true } })
      for (const vh of vistas) {
        const ya = await db.viewHistory.findFirst({ where: { userId: vh.userId, wordId: r.conservarId } })
        if (ya) await db.viewHistory.delete({ where: { id: vh.id } })
        else await db.viewHistory.update({ where: { id: vh.id }, data: { wordId: r.conservarId } })
      }
      const w = await db.dictionaryWord.findUnique({ where: { id: r.fichaId }, select: { status: true } })
      if (w && w.status !== "ARCHIVED") {
        await db.dictionaryWord.update({ where: { id: r.fichaId }, data: { status: "ARCHIVED" } })
        await db.auditLog.create({
          data: {
            action: "ARCHIVE",
            entity: "DictionaryWord",
            entityId: r.fichaId,
            changes: JSON.stringify({ status: { from: w.status, to: "ARCHIVED" }, responsable, motivo: r.motivo, conservada: r.conservarId }),
            userId: autorId,
            wordId: r.fichaId,
          },
        })
        tocaPublico = true
      }
      await db.ficha.update({ where: { id: r.fichaId }, data: { estado: "RETIRADO" } })
      await db.glosa.updateMany({ where: { fichaId: r.fichaId }, data: { estado: "RETIRADO" } })
      await db.escritura.updateMany({ where: { fichaId: r.fichaId }, data: { estado: "RETIRADO" } })
      await db.fichaPublicada.deleteMany({ where: { fichaId: r.fichaId } })
      await db.sugerencia.create({
        data: {
          tipo: "RETIRAR",
          elemento: "FICHA",
          elementoId: r.fichaId,
          fichaId: r.fichaId,
          contenido: {
            motivo: r.motivo,
            conservarId: r.conservarId,
            nota: "Aprobado por la administración del proyecto antes de que existiera la votación comunitaria.",
          },
          estado: "APROBADA",
          autorId,
        },
      })
      anota(r.fichaId, "estado", f.estado, "RETIRADO", `duplicado: ${r.motivo}`)
      retiradas++
    }
    resultado.retiradas = retiradas

    // 5) Una Version nueva por ficha cambiada.
    if (cambios.size) {
      const ultimas = await db.version.groupBy({
        by: ["elementoId"],
        where: { elemento: "FICHA", elementoId: { in: [...cambios.keys()] } },
        _max: { numero: true },
      })
      const ultima = new Map(ultimas.map((u) => [u.elementoId, u._max.numero ?? 0]))
      const r = await db.version.createMany({
        data: [...cambios.entries()].map(([id, c]) => ({
          elemento: "FICHA" as const,
          elementoId: id,
          numero: (ultima.get(id) ?? 0) + 1,
          datos: JSON.parse(
            JSON.stringify({ cambio: "clasificacion", antes: c.antes, despues: c.despues, motivo: c.motivo, responsable })
          ) as Prisma.InputJsonValue,
        })),
        skipDuplicates: true,
      })
      resultado.versiones = r.count
    }

    if (tocaPublico) await bumpContentVersion(db)
    return NextResponse.json({ modo: "aplicado", resumen: v.resumen, resultado })
  } catch (err) {
    console.error("Clasificación de fichas:", err)
    return NextResponse.json(
      { message: "Error interno del servidor", detalle: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    )
  }
}
