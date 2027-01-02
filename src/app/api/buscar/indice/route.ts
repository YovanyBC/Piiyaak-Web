import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { significadoDe } from "@/lib/fichas/territorio-formas"
import { indiceGuardado } from "@/lib/buscar/dentro"

/**
 * GET /api/buscar/indice — para buscar sin conexión en la app: la forma de
 * cada palabra en cada territorio y lo que hay dentro de las fichas
 * (conjugaciones, ejemplos, contexto cultural).
 *
 * formas[fichaId][territorioId] = [forma, audio o null, 1 si está validada]
 * significados[fichaId][territorioId] = español de esa forma, si allá quiere decir otra cosa
 */
export async function GET() {
  try {
    const [indice, escrituras, publicadas] = await Promise.all([
      indiceGuardado(db),
      db.escritura.findMany({
        where: {
          eliminadoEn: null,
          estado: { in: ["VALIDADO", "SEGUN_FUENTE"] },
          territorioId: { not: null },
          territorio: { publico: true },
          ficha: { eliminadoEn: null },
        },
        orderBy: [{ principal: "desc" }, { id: "asc" }],
        select: {
          fichaId: true,
          forma: true,
          territorioId: true,
          estado: true,
          rasgos: true,
          territorio: { select: { corto: true } },
          audios: { where: { eliminadoEn: null, estado: { in: ["VALIDADO", "SEGUN_FUENTE"] } }, orderBy: { creadoEn: "asc" }, take: 1, select: { mediaAssetId: true } },
        },
      }),
      db.dictionaryWord.findMany({ where: { status: "PUBLISHED" }, select: { id: true } }),
    ])
    const medios = await db.mediaAsset.findMany({
      where: { id: { in: escrituras.flatMap((e) => e.audios.map((a) => a.mediaAssetId)) } },
      select: { id: true, objectKey: true },
    })
    const base = (process.env.R2_PUBLIC_BASE_URL ?? "").replace(/\/$/, "")
    const urlDe = new Map(medios.map((m) => [m.id, `${base}/${m.objectKey}`]))
    const visibles = new Set(publicadas.map((w) => w.id))
    const territorios: Record<string, string> = {}
    const formas: Record<string, Record<string, [string, string | null, 0 | 1]>> = {}
    const significados: Record<string, Record<string, string>> = {}
    for (const e of escrituras) {
      const t = e.territorioId
      if (!t || !visibles.has(e.fichaId)) continue
      territorios[t] = e.territorio?.corto ?? t
      const f = (formas[e.fichaId] ??= {})
      const es = significadoDe(e.rasgos)
      if (!f[t] && es) (significados[e.fichaId] ??= {})[t] = es
      f[t] ??= [e.forma, (e.audios[0] && urlDe.get(e.audios[0].mediaAssetId)) || null, e.estado === "VALIDADO" ? 1 : 0]
    }
    return NextResponse.json(
      { territorios, formas, significados, indice: indice.filter((x) => visibles.has(x.fichaId)) },
      { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } }
    )
  } catch (e) {
    console.error("[buscar/indice]", e)
    return NextResponse.json({ error: "No disponible" }, { status: 503 })
  }
}
