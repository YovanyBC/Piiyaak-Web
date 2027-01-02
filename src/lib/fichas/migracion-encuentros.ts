/** Migración 20270102210000_encuentros, embebida para aplicarla desde el panel. */
export const MIGRACION_ENCUENTROS = {
  nombre: "20270102210000_encuentros",
  checksum: "d734ef9e432833a5c54a1eceec9592323051fe04428f373156b12e8f3645845c",
  sentencias: [
    "ALTER TABLE `Taller` ADD COLUMN IF NOT EXISTS `titulo` VARCHAR(120) NULL, ADD COLUMN IF NOT EXISTS `abierto` BOOLEAN NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS `anteriorId` VARCHAR(191) NULL",
    "ALTER TABLE `TallerFicha` ADD COLUMN IF NOT EXISTS `resumenContexto` TEXT NULL",
    "CREATE TABLE IF NOT EXISTS `AporteTaller` (`id` VARCHAR(191) NOT NULL, `tallerId` VARCHAR(191) NOT NULL, `fichaId` VARCHAR(191) NOT NULL, `userId` VARCHAR(191) NOT NULL, `dibujo` VARCHAR(10) NULL, `nasa` VARCHAR(10) NULL, `espanol` VARCHAR(10) NULL, `formaSugerida` VARCHAR(191) NULL, `espanolSugerido` VARCHAR(191) NULL, `comentarioDibujo` TEXT NULL, `comentarioNasa` TEXT NULL, `comentarioEspanol` TEXT NULL, `contexto` TEXT NULL, `omitida` BOOLEAN NOT NULL DEFAULT false, `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `actualizadoEn` DATETIME(3) NOT NULL, UNIQUE INDEX `AporteTaller_tallerId_fichaId_userId_key`(`tallerId`, `fichaId`, `userId`), INDEX `AporteTaller_fichaId_idx`(`fichaId`), PRIMARY KEY (`id`), CONSTRAINT `AporteTaller_tallerId_fkey` FOREIGN KEY (`tallerId`) REFERENCES `Taller`(`id`) ON DELETE CASCADE ON UPDATE CASCADE) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci",
  ],
}
