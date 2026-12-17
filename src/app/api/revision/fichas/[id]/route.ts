import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"

/** GET /api/revision/fichas/[id] → partes editables de la ficha (para el formulario de sugerencias). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAuth()
  if (error) return error
  const { id } = await params
  const ficha = await db.ficha.findUnique({
    where: { id },
    include: {
      glosas: { where: { eliminadoEn: null }, orderBy: { principal: "desc" } },
      escrituras: { where: { eliminadoEn: null }, orderBy: { principal: "desc" }, include: { territorio: { select: { nombre: true } } } },
    },
  })
  if (!ficha) return NextResponse.json({ message: "Esta palabra todavía no tiene ficha comunitaria" }, { status: 404 })
  const [categorias, territorios] = await Promise.all([
    db.categoriaGramatical.findMany({ orderBy: { orden: "asc" }, select: { id: true, nombre: true } }),
    db.territorio.findMany({ where: { id: { not: "nd" } }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
  ])
  return NextResponse.json({
    ficha: {
      id: ficha.id,
      categoriaId: ficha.categoriaId,
      notaCultural: ficha.notaCultural,
      glosas: ficha.glosas.map((g) => ({ id: g.id, texto: g.texto, principal: g.principal })),
      escrituras: ficha.escrituras.map((e) => ({ id: e.id, forma: e.forma, territorio: e.territorio?.nombre ?? null, territorioId: e.territorioId, principal: e.principal })),
    },
    categorias,
    territorios,
  })
}
