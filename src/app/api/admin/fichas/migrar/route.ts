import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { planificarMigracion, resumenPlan } from "@/lib/fichas/migrar-palabras"
import { construirPublicadas } from "@/lib/fichas/ficha-publicada"
import { aplicarPlan, type DbFichas } from "@/lib/fichas/aplicar-plan"

/**
 * POST /api/admin/fichas/migrar (solo admin) — fase 2 del modelo por conceptos.
 *
 * Por defecto es un ENSAYO: calcula qué se crearía y la lista de casos para
 * revisión humana, sin escribir nada. Con `?aplicar=1` escribe las filas
 * nuevas (idempotente: repetirlo no duplica). Nunca modifica `DictionaryWord`
 * ni nada de lo que hoy leen la web y la app.
 */
export async function POST(req: Request) {
  const { error } = await requireRole("admin")
  if (error) return error
  const aplicar = new URL(req.url).searchParams.get("aplicar") === "1"
  try {
    const palabras = await db.dictionaryWord.findMany({
      select: {
        id: true,
        spanish: true,
        nasaYuwe: true,
        category: true,
        culturalContext: true,
        examples: true,
        audioUrl: true,
        illustrationUrl: true,
        status: true,
        createdAt: true,
      },
    })
    const medios = await db.mediaAsset.findMany({ select: { id: true, objectKey: true, filename: true } })
    const plan = planificarMigracion(palabras, medios, process.env.R2_PUBLIC_BASE_URL ?? "")
    const publicadas = construirPublicadas(plan, palabras)

    const respuesta = {
      modo: aplicar ? "aplicado" : "ensayo",
      resumen: { ...resumenPlan(plan), publicadas: publicadas.length },
      casos: plan.casos,
    }
    if (!aplicar) return NextResponse.json(respuesta)

    const creados = await aplicarPlan(db as unknown as DbFichas, plan, publicadas)
    return NextResponse.json({ ...respuesta, creados })
  } catch (err) {
    console.error("Migración de fichas:", err)
    return NextResponse.json({ message: "Error interno del servidor" }, { status: 500 })
  }
}
