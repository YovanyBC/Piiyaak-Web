import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { backfillMediaSha256 } from "@/lib/media/backfill-sha256"
import { backfillLegacyImages } from "@/lib/media/backfill-images"
import { getObjectBytes } from "@/lib/r2"

/**
 * POST /api/admin/media/backfill-sha256 (solo admin)
 *
 * Registra la huella (sha256) de los audios e ilustraciones subidos antes
 * del registro de medios. Sin esto, el robot del contenido offline falla
 * con "referencias sin fila con hash" (código 3). Equivale a
 * `prisma/backfill-media-sha256.ts`, más las ilustraciones legacy.
 * Idempotente y no destructivo: nunca borra filas ni objetos.
 */
export async function POST() {
  const { error } = await requireRole("admin")
  if (error) return error
  try {
    const media = await backfillMediaSha256({ db, fetchBytes: getObjectBytes })
    const images = await backfillLegacyImages({
      db,
      fetchBytes: getObjectBytes,
      publicBase: process.env.R2_PUBLIC_BASE_URL ?? "",
    })
    return NextResponse.json({ media, images })
  } catch (err) {
    console.error("Backfill sha256 error:", err)
    return NextResponse.json({ message: "Error interno del servidor" }, { status: 500 })
  }
}
