/**
 * Regenera la «ficha publicada» de una ficha a partir de la base (no del plan
 * de migración). Se llama cada vez que una sugerencia aprobada cambia algo.
 * Solo incluye lo visible: VALIDADO o SEGUN_FUENTE.
 */
import type { Prisma, PrismaClient } from "@prisma/client"
import type { FichaPublicadaDatos } from "./ficha-publicada"

type Tx = Prisma.TransactionClient | PrismaClient

const VISIBLE = ["VALIDADO", "SEGUN_FUENTE"] as const
const esVisible = (e: string) => (VISIBLE as readonly string[]).includes(e)

/** Cómo se conjuga el verbo va por /api/gramatica/formas; aquí solo los rasgos de la variante. */
function sinVerbo(r: Record<string, unknown> | null): Record<string, string> | null {
  if (!r) return null
  const { verbo: _verbo, ...resto } = r
  return Object.keys(resto).length ? (resto as Record<string, string>) : null
}

export async function regenerarPublicada(tx: Tx, fichaId: string) {
  const ficha = await tx.ficha.findUnique({
    where: { id: fichaId },
    include: {
      categoria: true,
      glosas: true,
      escrituras: { include: { fuente: true, audios: true } },
      ilustraciones: true,
      temas: { include: { tema: { include: { padre: true } } } },
    },
  })
  if (!ficha || !esVisible(ficha.estado) || ficha.eliminadoEn) {
    await tx.fichaPublicada.deleteMany({ where: { fichaId } })
    return null
  }

  // Las URL públicas siguen siendo las de la palabra (mismo origen que hoy).
  const w = await tx.dictionaryWord.findUnique({ where: { id: fichaId }, select: { audioUrl: true, illustrationUrl: true } })

  const glosas = ficha.glosas
    .filter((g) => esVisible(g.estado) && !g.eliminadoEn)
    .sort((a, b) => Number(b.principal) - Number(a.principal))
  const escrituras = ficha.escrituras
    .filter((e) => esVisible(e.estado) && !e.eliminadoEn)
    .sort((a, b) => Number(b.principal) - Number(a.principal))
    .map((e) => ({
      forma: e.forma,
      territorioId: e.territorioId,
      alfabeto: e.alfabeto,
      rasgos: sinVerbo(e.rasgos as Record<string, unknown> | null),
      estado: e.estado,
      fuente: e.fuente ? { codigo: e.fuente.codigo, corto: e.fuente.corto } : null,
      audios: e.audios.some((a) => esVisible(a.estado) && !a.eliminadoEn) && e.principal && w?.audioUrl ? [w.audioUrl] : [],
    }))
  const ilus = ficha.ilustraciones.find((i) => esVisible(i.estado) && !i.eliminadoEn)
  const ilusUrl = ilus && w?.illustrationUrl ? w.illustrationUrl : null

  const datos: FichaPublicadaDatos = {
    id: ficha.id,
    codigo: ficha.codigo,
    slug: ficha.slug,
    spanish: glosas[0]?.texto ?? "",
    nasaYuwe: escrituras[0]?.forma ?? "",
    category: ficha.categoriaId,
    audioUrl: escrituras[0]?.audios[0] ?? null,
    illustrationUrl: ilusUrl,
    categoria: ficha.categoria?.nombre ?? null,
    glosas: glosas.map((g) => ({ texto: g.texto, principal: g.principal })),
    escrituras,
    ilustracion: ilus && ilusUrl ? { url: ilusUrl, credito: ilus.credito, generadaIa: ilus.generadaIa } : null,
    temas: ficha.temas.map((t) => (t.tema.padre ? `${t.tema.padre.nombre} › ${t.tema.nombre}` : t.tema.nombre)),
    notaCultural: ficha.notaCultural,
    prestamoLengua: ficha.prestamoLengua,
  }
  const json = JSON.parse(JSON.stringify(datos)) as Prisma.InputJsonValue
  await tx.fichaPublicada.upsert({
    where: { fichaId },
    create: { fichaId, datos: json },
    update: { datos: json },
  })
  return datos
}
