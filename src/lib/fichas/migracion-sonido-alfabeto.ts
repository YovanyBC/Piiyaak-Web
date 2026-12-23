/** Migración 20261223180000_sonido_alfabeto, embebida para aplicarla desde el panel. */
export const MIGRACION_SONIDO_ALFABETO = {
  nombre: "20261223180000_sonido_alfabeto",
  checksum: "5a4f12b8dd56e2e385802dfad9ef1076b0387be8fcf44a32af1265384e5f1918",
  sentencias: [
    "CREATE TABLE IF NOT EXISTS `SonidoAlfabeto` (`id` VARCHAR(16) NOT NULL, `audioUrl` VARCHAR(500) NULL, `ejemploId` VARCHAR(191) NULL, `actualizadoPor` VARCHAR(191) NULL, `updatedAt` DATETIME(3) NOT NULL, PRIMARY KEY (`id`)) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci",
  ],
}
