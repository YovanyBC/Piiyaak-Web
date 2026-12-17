import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"

/** GET /api/revision/opciones → territorios y categorías para los formularios. */
export async function GET() {
  const { session, error } = await requireAuth()
  if (error) return error
  const [territorios, categorias, mandatos] = await Promise.all([
    db.territorio.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true, corto: true } }),
    db.categoriaGramatical.findMany({ orderBy: { orden: "asc" }, select: { id: true, nombre: true } }),
    db.miembroTerritorio.findMany({
      where: { userId: session.user.id, rol: "REPRESENTANTE", desde: { lte: new Date() }, OR: [{ hasta: null }, { hasta: { gt: new Date() } }] },
      select: { territorioId: true },
    }),
  ])
  return NextResponse.json({ territorios, categorias, represento: mandatos.map((m) => m.territorioId) })
}
