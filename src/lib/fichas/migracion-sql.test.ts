import { describe, it, expect, vi } from "vitest"
import { createHash } from "crypto"
import { readFileSync } from "fs"
import { join } from "path"
import { MIGRACION_CHECKSUM, MIGRACION_NOMBRE, MIGRACION_SENTENCIAS } from "./migracion-sql"
import { aplicarMigracionFichas } from "./aplicar-migracion"

const archivo = join(process.cwd(), "prisma/migrations", MIGRACION_NOMBRE, "migration.sql")

describe("migracion-sql (copia embebida de la migración)", () => {
  it("la suma coincide con el archivo de Prisma (misma que calcula migrate deploy)", () => {
    const bytes = readFileSync(archivo)
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(MIGRACION_CHECKSUM)
  })

  it("las sentencias son las del archivo, sin comentarios", () => {
    const sql = readFileSync(archivo, "utf8")
      .split("\n")
      .filter((l) => !l.trim().startsWith("--"))
      .join("\n")
    const esperadas = sql
      .split(";\n")
      .map((s) => s.trim().replace(/;$/, ""))
      .filter(Boolean)
    expect(MIGRACION_SENTENCIAS).toEqual(esperadas)
    expect(MIGRACION_SENTENCIAS.every((s) => /^(CREATE TABLE IF NOT EXISTS|ALTER TABLE `\w+` ADD CONSTRAINT)/.test(s))).toBe(true)
  })
})

describe("aplicarMigracionFichas", () => {
  const fake = (yaAplicada: boolean, hayTabla = true) => {
    const ejecutadas: string[] = []
    return {
      ejecutadas,
      db: {
        $queryRawUnsafe: vi.fn(async (q: string) =>
          q.includes("information_schema") ? [{ n: hayTabla ? 1 : 0 }] : [{ n: yaAplicada ? 1 : 0 }]
        ),
        $executeRawUnsafe: vi.fn(async (q: string) => {
          ejecutadas.push(q)
          return 0
        }),
      },
    }
  }

  it("no hace nada si ya está registrada", async () => {
    const f = fake(true)
    expect(await aplicarMigracionFichas(f.db as never)).toEqual({ estado: "ya-aplicada" })
    expect(f.ejecutadas).toHaveLength(0)
  })

  it("aplica todas las sentencias y la registra en _prisma_migrations", async () => {
    const f = fake(false)
    const r = await aplicarMigracionFichas(f.db as never)
    expect(r).toEqual({ estado: "aplicada", sentencias: MIGRACION_SENTENCIAS.length, registradaEnPrisma: true })
    expect(f.ejecutadas).toHaveLength(MIGRACION_SENTENCIAS.length + 1)
    expect(f.ejecutadas.at(-1)).toContain("_prisma_migrations")
  })

  it("si no existe el registro de Prisma, aplica igual y lo informa", async () => {
    const f = fake(false, false)
    const r = await aplicarMigracionFichas(f.db as never)
    expect(r).toMatchObject({ estado: "aplicada", registradaEnPrisma: false })
    expect(f.ejecutadas).toHaveLength(MIGRACION_SENTENCIAS.length)
  })
})

describe("migración de identidad de territorios (embebida)", () => {
  it("la suma y la sentencia coinciden con el archivo de Prisma", async () => {
    const { MIGRACION_TERRITORIOS } = await import("./migracion-territorios")
    const ruta = join(process.cwd(), "prisma/migrations", MIGRACION_TERRITORIOS.nombre, "migration.sql")
    expect(createHash("sha256").update(readFileSync(ruta)).digest("hex")).toBe(MIGRACION_TERRITORIOS.checksum)
    const sql = readFileSync(ruta, "utf8").split("\n").filter((l) => !l.trim().startsWith("--")).join("\n").trim().replace(/;$/, "")
    expect(MIGRACION_TERRITORIOS.sentencias).toEqual([sql])
  })
})

describe("migración del encabezado del diccionario por territorio (embebida)", () => {
  it("la suma y la sentencia coinciden con el archivo de Prisma", async () => {
    const { MIGRACION_TERRITORIO_DICCIONARIO: M } = await import("./migracion-territorio-diccionario")
    const ruta = join(process.cwd(), "prisma/migrations", M.nombre, "migration.sql")
    expect(createHash("sha256").update(readFileSync(ruta)).digest("hex")).toBe(M.checksum)
    const sql = readFileSync(ruta, "utf8").split("\n").filter((l) => !l.trim().startsWith("--")).join("\n").trim().replace(/;$/, "")
    expect(M.sentencias).toEqual([sql])
  })
})

describe("migración de las terminaciones por territorio (embebida)", () => {
  it("la suma y la sentencia coinciden con el archivo de Prisma", async () => {
    const { MIGRACION_PERFIL_VERBAL: M } = await import("./migracion-perfil-verbal")
    const ruta = join(process.cwd(), "prisma/migrations", M.nombre, "migration.sql")
    expect(createHash("sha256").update(readFileSync(ruta)).digest("hex")).toBe(M.checksum)
    const sql = readFileSync(ruta, "utf8").split("\n").filter((l) => !l.trim().startsWith("--")).join("\n").trim().replace(/;$/, "")
    expect(M.sentencias).toEqual([sql])
  })
})

describe("migración de las palabras recopiladas (embebida)", () => {
  it("la suma y la sentencia coinciden con el archivo de Prisma", async () => {
    const { MIGRACION_ENTRADA_RECOPILADA: M } = await import("./migracion-entrada-recopilada")
    const ruta = join(process.cwd(), "prisma/migrations", M.nombre, "migration.sql")
    expect(createHash("sha256").update(readFileSync(ruta)).digest("hex")).toBe(M.checksum)
    const sql = readFileSync(ruta, "utf8").split("\n").filter((l) => !l.trim().startsWith("--")).join("\n").trim().replace(/;$/, "")
    expect(M.sentencias).toEqual([sql])
  })
})

describe("migración de las fichas propuestas (embebida)", () => {
  it("la suma y la sentencia coinciden con el archivo de Prisma", async () => {
    const { MIGRACION_FICHAS_PROPUESTAS: M } = await import("./migracion-fichas-propuestas")
    const ruta = join(process.cwd(), "prisma/migrations", M.nombre, "migration.sql")
    expect(createHash("sha256").update(readFileSync(ruta)).digest("hex")).toBe(M.checksum)
    const sql = readFileSync(ruta, "utf8").split("\n").filter((l) => !l.trim().startsWith("--")).join("\n").trim().replace(/;$/, "")
    expect(M.sentencias).toEqual([sql])
  })
})

describe("migración de los encuentros (embebida)", () => {
  it("la suma y las sentencias coinciden con el archivo de Prisma", async () => {
    const { MIGRACION_ENCUENTROS: M } = await import("./migracion-encuentros")
    const ruta = join(process.cwd(), "prisma/migrations", M.nombre, "migration.sql")
    expect(createHash("sha256").update(readFileSync(ruta)).digest("hex")).toBe(M.checksum)
    const sql = readFileSync(ruta, "utf8").split("\n").filter((l) => !l.startsWith("--")).join("\n")
    expect(M.sentencias).toEqual(sql.split(/;\n/).map((x) => x.trim()).filter(Boolean))
  })
})
