import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { TODOS_LOS_SONIDOS } from "@/lib/alfabeto"

/**
 * PUT { audioUrl?: string|null, ejemploId?: string|null } — guarda la
 * grabación del sonido y/o la palabra de ejemplo. ejemploId null vuelve a la
 * sugerencia automática.
 */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireRole("editor")
  if (error) return error
  const id = decodeURIComponent((await params).id)
  if (!TODOS_LOS_SONIDOS.includes(id)) return NextResponse.json({ message: "Sonido desconocido" }, { status: 404 })
  const b = (await req.json().catch(() => ({}))) as { audioUrl?: string | null; ejemploId?: string | null }
  const data: { audioUrl?: string | null; ejemploId?: string | null; actualizadoPor: string | null } = {
    actualizadoPor: session?.user?.name || session?.user?.email || null,
  }
  if ("audioUrl" in b) data.audioUrl = b.audioUrl ? String(b.audioUrl).slice(0, 500) : null
  if ("ejemploId" in b) {
    if (b.ejemploId) {
      const w = await db.dictionaryWord.findUnique({ where: { id: String(b.ejemploId) }, select: { id: true } })
      if (!w) return NextResponse.json({ message: "Palabra no encontrada" }, { status: 400 })
    }
    data.ejemploId = b.ejemploId ? String(b.ejemploId) : null
  }
  const s = await db.sonidoAlfabeto.upsert({ where: { id }, create: { id, ...data }, update: data })
  // La página pública se guarda 10 min en caché: que el cambio se vea ya.
  revalidatePath("/sonidos")
  return NextResponse.json({ sonido: s })
}
