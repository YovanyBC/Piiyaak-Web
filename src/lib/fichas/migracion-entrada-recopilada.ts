/** Migración 20270102130000_entrada_recopilada, embebida para aplicarla desde el panel. */
export const MIGRACION_ENTRADA_RECOPILADA = {
  nombre: "20270102130000_entrada_recopilada",
  checksum: "6402e245fc93f9721db223a527389d6129453c479457dd35eb7d4caae27341af",
  sentencias: [
    "CREATE TABLE IF NOT EXISTS `EntradaRecopilada` (\n    `id` VARCHAR(191) NOT NULL,\n    `recopilacion` VARCHAR(40) NOT NULL,\n    `numero` INTEGER NOT NULL,\n    `territorioId` VARCHAR(191) NULL,\n    `tema` VARCHAR(80) NULL,\n    `forma` VARCHAR(191) NOT NULL,\n    `espanol` VARCHAR(500) NOT NULL,\n    `ejemplo` TEXT NULL,\n    `referencia` VARCHAR(191) NULL,\n    `audioUrl` VARCHAR(500) NULL,\n    `fotoUrl` VARCHAR(500) NULL,\n    `dudosa` BOOLEAN NOT NULL DEFAULT false,\n    `decision` VARCHAR(20) NULL,\n    `nota` TEXT NULL,\n    `revisadaPor` VARCHAR(191) NULL,\n    `actualizadoEn` DATETIME(3) NOT NULL,\n    UNIQUE INDEX `EntradaRecopilada_recopilacion_numero_key`(`recopilacion`, `numero`),\n    PRIMARY KEY (`id`)\n) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci",
  ],
}
