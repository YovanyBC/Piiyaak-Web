/**
 * Escribe en la base el plan de `planificarMigracion`. IDEMPOTENTE: usa
 * `createMany({ skipDuplicates: true })` con ids estables (`glosa-<id>`,
 * `esc-<id>`…), así que correrlo dos veces no duplica nada. Nunca modifica ni
 * borra filas existentes, ni toca `DictionaryWord`.
 */
import territoriosPaquete from "@/data/piiyaak/territorios.json"
import { FUENTE_INICIAL, TERRITORIO_INICIAL, type Plan } from "./migrar-palabras"
import type { FichaPublicadaDatos } from "./ficha-publicada"

type CreateMany = { createMany: (args: { data: unknown[]; skipDuplicates?: boolean }) => Promise<{ count: number }> }

export type DbFichas = {
  territorio: CreateMany
  territorioCercano: CreateMany
  fuente: CreateMany
  categoriaGramatical: CreateMany
  tema: CreateMany
  ficha: CreateMany
  fichaTema: CreateMany
  glosa: CreateMany
  escritura: CreateMany
  audio: CreateMany
  ilustracion: CreateMany
  version: CreateMany
  fichaPublicada: CreateMany
}

type TerritoriosJson = {
  territorios: Record<string, { nombre: string; corto: string }>
  cercanos: Record<string, string[]>
  lugares?: Record<string, { nombre: string; sub?: string }>
}

const sinNulos = <T extends Record<string, unknown>>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined))

export async function aplicarPlan(db: DbFichas, plan: Plan, publicadas: FichaPublicadaDatos[]) {
  const t = territoriosPaquete as TerritoriosJson
  const creados: Record<string, number> = {}
  const crea = async (nombre: keyof DbFichas, data: unknown[]) => {
    if (!data.length) return (creados[nombre] = 0)
    const r = await db[nombre].createMany({ data, skipDuplicates: true })
    creados[nombre] = r.count
  }

  // Territorios del paquete. Solo Wila queda público: es el territorio del
  // contenido que ya está en línea. Los demás esperan validación comunitaria.
  await crea(
    "territorio",
    Object.entries(t.territorios).map(([id, v]) =>
      sinNulos({
        id,
        nombre: v.nombre,
        corto: v.corto,
        lugar: t.lugares?.[id]?.nombre ?? null,
        lugarSub: t.lugares?.[id]?.sub ?? null,
        publico: id === TERRITORIO_INICIAL,
      })
    )
  )
  await crea(
    "territorioCercano",
    Object.entries(t.cercanos).flatMap(([id, lista]) =>
      lista
        .filter((c) => c !== id && t.territorios[c])
        .map((c, i) => ({ territorioId: id, cercanoId: c, orden: i + 1 }))
    )
  )
  await crea("fuente", [FUENTE_INICIAL])
  await crea("categoriaGramatical", plan.categorias.map((c, i) => ({ ...c, orden: i })))

  // Temas: primero los padres (los hijos los referencian).
  const profundidad = (id: string | null): number =>
    id ? 1 + profundidad(plan.temas.find((x) => x.id === id)?.padreId ?? null) : 0
  const temas = [...plan.temas].sort((a, b) => profundidad(a.padreId) - profundidad(b.padreId))
  for (const nivel of [...new Set(temas.map((x) => profundidad(x.padreId)))]) {
    const filas = temas.filter((x) => profundidad(x.padreId) === nivel).map(sinNulos)
    const r = await db.tema.createMany({ data: filas, skipDuplicates: true })
    creados.tema = (creados.tema ?? 0) + r.count
  }

  await crea("ficha", plan.fichas.map(sinNulos))
  await crea("fichaTema", plan.fichaTemas)
  await crea("glosa", plan.glosas)
  await crea("escritura", plan.escrituras.map(sinNulos))
  await crea("audio", plan.audios)
  await crea("ilustracion", plan.ilustraciones.map(sinNulos))

  // Versión 1 de cada ficha: punto de partida del historial (comparar, volver atrás).
  await crea(
    "version",
    plan.fichas.map((f) => ({
      id: `ver-ficha-${f.id}-1`,
      elemento: "FICHA",
      elementoId: f.id,
      numero: 1,
      // JSON puro (las fechas pasan a texto ISO).
      datos: JSON.parse(
        JSON.stringify({
          origen: "migracion-dictionaryword",
          ficha: f,
          glosas: plan.glosas.filter((g) => g.fichaId === f.id),
          escrituras: plan.escrituras.filter((e) => e.fichaId === f.id),
        })
      ),
    }))
  )
  await crea(
    "fichaPublicada",
    publicadas.map((p) => ({ fichaId: p.id, datos: p }))
  )
  return creados
}
