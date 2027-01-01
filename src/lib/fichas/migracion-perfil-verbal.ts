/** Migración 20270102060000_perfil_verbal, embebida para aplicarla desde el panel. */
export const MIGRACION_PERFIL_VERBAL = {
  nombre: "20270102060000_perfil_verbal",
  checksum: "a63ae4d2b0b7250182d8ee126a5b527ac17fa9ee7474a1a7c3e41b70523f5920",
  sentencias: [
    "CREATE TABLE IF NOT EXISTS `PerfilVerbal` (\n    `territorioId` VARCHAR(191) NOT NULL,\n    `estado` ENUM('EN_USO', 'PLANTILLA') NOT NULL DEFAULT 'PLANTILLA',\n    `heredaDe` VARCHAR(191) NULL,\n    `cambios` JSON NOT NULL,\n    `editadoPor` VARCHAR(191) NULL,\n    `actualizadoEn` DATETIME(3) NOT NULL,\n    PRIMARY KEY (`territorioId`)\n) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci",
  ],
}
