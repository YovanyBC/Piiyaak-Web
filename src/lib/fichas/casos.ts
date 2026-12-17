/**
 * Casos por revisar: lo que la migración no pudo decidir sola (escrituras
 * repetidas, un español con dos escrituras, letras raras…). Se recalculan
 * sobre los datos de hoy, así que los casos resueltos desaparecen solos.
 */
import type { PrismaClient } from "@prisma/client"
import { planificarMigracion, type TipoCaso } from "./migrar-palabras"

export const TIPOS_PARA_PERSONAS: Record<string, { titulo: string; ayuda: string }> = {
  DUPLICADO: { titulo: "Repetida", ayuda: "Misma palabra y mismo significado. Propón retirar una (la favorita de la gente pasa a la otra)." },
  MISMA_ESCRITURA: { titulo: "Misma escritura, otro significado", ayuda: "¿Son palabras distintas que se escriben igual, o una está mal escrita?" },
  MISMO_ESPANOL: { titulo: "Mismo español, otra escritura", ayuda: "¿Es una variante de otro territorio, un sinónimo, o un error?" },
  ALFABETO: { titulo: "Letras dudosas", ayuda: "Tiene marcas que no son de la escritura de su territorio. Revisa la escritura." },
  CATEGORIA: { titulo: "Categoría", ayuda: "La categoría no está en la lista. Propón la correcta." },
  EJEMPLO_INVALIDO: { titulo: "Ejemplo incompleto", ayuda: "El ejemplo está vacío o mal cargado." },
}

export async function casosActuales(db: PrismaClient) {
  const palabras = await db.dictionaryWord.findMany({
    where: { status: { not: "ARCHIVED" } },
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
  const plan = planificarMigracion(palabras, [], "")
  const porId = new Map(palabras.map((p) => [p.id, p]))
  return plan.casos
    .filter((c) => c.tipo in TIPOS_PARA_PERSONAS)
    .map((c) => ({
      clave: `${c.tipo}:${[...c.fichaIds].sort().join(",")}`,
      tipo: c.tipo as TipoCaso,
      ...TIPOS_PARA_PERSONAS[c.tipo]!,
      detalle: c.detalle,
      fichas: c.fichaIds.map((id) => ({ id, nasaYuwe: porId.get(id)?.nasaYuwe ?? "", spanish: porId.get(id)?.spanish ?? "" })),
    }))
}
