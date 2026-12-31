import { NextResponse } from "next/server"
import { db } from "@/lib/db"

/**
 * GET /api/enlaces — lista pública de palabras publicadas con su código y su
 * enlace fijo, para armar cartillas y QR. `?formato=csv` la da como tabla.
 */
export const revalidate = 0

const celda = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)

export async function GET(req: Request) {
  const [palabras, fichas] = await Promise.all([
    db.dictionaryWord.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, spanish: true, nasaYuwe: true, audioUrl: true, illustrationUrl: true },
      orderBy: { spanish: "asc" },
    }),
    db.ficha.findMany({ where: { eliminadoEn: null }, select: { id: true, codigo: true } }),
  ])
  const codigo = new Map(fichas.map((f) => [f.id, f.codigo]))
  const filas = palabras.flatMap((w) => {
    const c = codigo.get(w.id)
    return c
      ? [{ codigo: c, espanol: w.spanish, nasaYuwe: w.nasaYuwe, enlace: `https://piiyaak.com/p/${c}`, tieneAudio: Boolean(w.audioUrl), ilustracion: w.illustrationUrl }]
      : []
  })
  if (new URL(req.url).searchParams.get("formato") === "csv") {
    const csv = [
      "codigo,espanol,nasa_yuwe,enlace,tiene_audio,ilustracion",
      ...filas.map((f) => [f.codigo, f.espanol, f.nasaYuwe, f.enlace, f.tieneAudio ? "si" : "no", f.ilustracion ?? ""].map(celda).join(",")),
    ].join("\r\n")
    return new NextResponse("\uFEFF" + csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'inline; filename="enlaces-piiyaak.csv"' } })
  }
  return NextResponse.json({ total: filas.length, palabras: filas })
}
