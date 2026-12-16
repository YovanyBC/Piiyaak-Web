import { randomUUID } from "crypto"
import { MIGRACION_CHECKSUM, MIGRACION_NOMBRE, MIGRACION_SENTENCIAS } from "./migracion-sql"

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
  const tablaPrisma = await db.$queryRawUnsafe<{ n: number | bigint }[]>(
    "SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = '_prisma_migrations'"
  )
  const hayRegistro = Number(tablaPrisma[0]?.n ?? 0) > 0

  if (hayRegistro) {
    const ya = await db.$queryRawUnsafe<{ n: number | bigint }[]>(
      "SELECT COUNT(*) AS n FROM `_prisma_migrations` WHERE migration_name = ? AND finished_at IS NOT NULL AND rolled_back_at IS NULL",
      MIGRACION_NOMBRE
    )
    if (Number(ya[0]?.n ?? 0) > 0) return { estado: "ya-aplicada" }
  }

  const inicio = new Date()
  for (const sentencia of MIGRACION_SENTENCIAS) {
    await db.$executeRawUnsafe(sentencia)
  }

  if (hayRegistro) {
    await db.$executeRawUnsafe(
      "INSERT INTO `_prisma_migrations` (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) VALUES (?, ?, CURRENT_TIMESTAMP(3), ?, NULL, NULL, ?, 1)",
      randomUUID(),
      MIGRACION_CHECKSUM,
      MIGRACION_NOMBRE,
      inicio
    )
  }
  return { estado: "aplicada", sentencias: MIGRACION_SENTENCIAS.length, registradaEnPrisma: hayRegistro }
}
