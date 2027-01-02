import { randomUUID } from "crypto"
import { MIGRACION_CHECKSUM, MIGRACION_NOMBRE, MIGRACION_SENTENCIAS } from "./migracion-sql"
import { MIGRACION_TERRITORIOS } from "./migracion-territorios"
import { MIGRACION_TERRITORIO_DICCIONARIO } from "./migracion-territorio-diccionario"
import { MIGRACION_SONIDO_ALFABETO } from "./migracion-sonido-alfabeto"
import { MIGRACION_SONIDO_BIN } from "./migracion-sonido-bin"
import { MIGRACION_GRAMATICA } from "./migracion-gramatica"
import { MIGRACION_EJEMPLOS_PIEZAS } from "./migracion-ejemplos-piezas"
import { MIGRACION_ENTRADA_RECOPILADA } from "./migracion-entrada-recopilada"
import { MIGRACION_ENCUENTROS } from "./migracion-encuentros"
import { MIGRACION_FICHAS_PROPUESTAS } from "./migracion-fichas-propuestas"
import { MIGRACION_PERFIL_VERBAL } from "./migracion-perfil-verbal"

export type Migracion = { nombre: string; checksum: string; sentencias: string[] }

const FICHAS: Migracion = { nombre: MIGRACION_NOMBRE, checksum: MIGRACION_CHECKSUM, sentencias: MIGRACION_SENTENCIAS }

/** Migraciones que Hostinger no aplica solo, en orden. */
export const MIGRACIONES_PENDIENTES: Migracion[] = [FICHAS, MIGRACION_TERRITORIOS, MIGRACION_TERRITORIO_DICCIONARIO, MIGRACION_SONIDO_ALFABETO, MIGRACION_SONIDO_BIN, MIGRACION_GRAMATICA, MIGRACION_EJEMPLOS_PIEZAS, MIGRACION_PERFIL_VERBAL, MIGRACION_ENTRADA_RECOPILADA, MIGRACION_FICHAS_PROPUESTAS, MIGRACION_ENCUENTROS]

type DbRaw = {
  $queryRawUnsafe: <T = unknown>(q: string, ...v: unknown[]) => Promise<T>
  $executeRawUnsafe: (q: string, ...v: unknown[]) => Promise<number>
}

export type ResultadoMigracion =
  | { estado: "ya-aplicada" }
  | { estado: "aplicada"; sentencias: number; registradaEnPrisma: boolean }

/**
 * Aplica la migración del modelo por conceptos (solo crea tablas nuevas; es
 * idempotente) y la registra en `_prisma_migrations` como lo haría
 * `prisma migrate deploy`, para que el historial de Prisma quede al día.
 */
export async function aplicarMigracionFichas(db: DbRaw): Promise<ResultadoMigracion> {
  return aplicarMigracion(db, FICHAS)
}

/** Aplica una migración embebida (idempotente) y la registra como Prisma. */
export async function aplicarMigracion(db: DbRaw, m: Migracion): Promise<ResultadoMigracion> {
  const tablaPrisma = await db.$queryRawUnsafe<{ n: number | bigint }[]>(
    "SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = '_prisma_migrations'"
  )
  const hayRegistro = Number(tablaPrisma[0]?.n ?? 0) > 0

  if (hayRegistro) {
    const ya = await db.$queryRawUnsafe<{ n: number | bigint }[]>(
      "SELECT COUNT(*) AS n FROM `_prisma_migrations` WHERE migration_name = ? AND finished_at IS NOT NULL AND rolled_back_at IS NULL",
      m.nombre
    )
    if (Number(ya[0]?.n ?? 0) > 0) return { estado: "ya-aplicada" }
  }

  const inicio = new Date()
  for (const sentencia of m.sentencias) {
    await db.$executeRawUnsafe(sentencia)
  }

  if (hayRegistro) {
    await db.$executeRawUnsafe(
      "INSERT INTO `_prisma_migrations` (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) VALUES (?, ?, CURRENT_TIMESTAMP(3), ?, NULL, NULL, ?, 1)",
      randomUUID(),
      m.checksum,
      m.nombre,
      inicio
    )
  }
  return { estado: "aplicada", sentencias: m.sentencias.length, registradaEnPrisma: hayRegistro }
}
