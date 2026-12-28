/** Migración 20261228120000_gramatica, embebida para aplicarla desde el panel. */
export const MIGRACION_GRAMATICA = {
  nombre: "20261228120000_gramatica",
  checksum: "040db8dffecea7c3f89a36235aec76a495f20fdc98e8886b423bdb1beedd5762",
  sentencias: [
    "ALTER TABLE `Ficha` ADD COLUMN IF NOT EXISTS `claseRaiz` ENUM('N', 'VN', 'Q', 'V') NULL",
    "ALTER TABLE `Ficha` ADD COLUMN IF NOT EXISTS `claseVerbo` ENUM('DESCRIPTIVO', 'ACCION') NULL",
    "ALTER TABLE `Ficha` ADD COLUMN IF NOT EXISTS `vocalImperfectivo` VARCHAR(191) NULL",
    "ALTER TABLE `Ficha` ADD COLUMN IF NOT EXISTS `raizLarga` VARCHAR(191) NULL",
    "ALTER TABLE `Ficha` ADD COLUMN IF NOT EXISTS `lexicoEstado` ENUM('BORRADOR', 'EN_REVISION', 'SEGUN_FUENTE', 'CAMBIOS_PEDIDOS', 'VALIDADO', 'RECHAZADO', 'RETIRADO') NOT NULL DEFAULT 'BORRADOR'",
    "ALTER TABLE `FormaGramatical` ADD COLUMN IF NOT EXISTS `propuestaMotor` VARCHAR(191) NULL",
    "ALTER TABLE `FormaGramatical` ADD COLUMN IF NOT EXISTS `coincide` BOOLEAN NULL",
    "ALTER TABLE `FormaGramatical` ADD COLUMN IF NOT EXISTS `fuente` VARCHAR(191) NULL",
    "ALTER TABLE `FormaGramatical` ADD COLUMN IF NOT EXISTS `creadoPor` VARCHAR(191) NULL",
    "ALTER TABLE `FormaGramatical` ADD COLUMN IF NOT EXISTS `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)",
    "CREATE TABLE IF NOT EXISTS `Morfema` (\n    `id` VARCHAR(191) NOT NULL,\n    `forma` VARCHAR(191) NOT NULL,\n    `formaCorta` VARCHAR(191) NULL,\n    `tipo` VARCHAR(191) NOT NULL DEFAULT 'sufijo',\n    `grupo` VARCHAR(191) NOT NULL,\n    `rasgo` VARCHAR(191) NOT NULL,\n    `significado` VARCHAR(191) NOT NULL,\n    `territorioId` VARCHAR(191) NULL,\n    `fichaId` VARCHAR(191) NULL,\n    `ejemplo` VARCHAR(191) NULL,\n    `orden` INTEGER NOT NULL DEFAULT 0,\n    `estado` ENUM('BORRADOR', 'EN_REVISION', 'SEGUN_FUENTE', 'CAMBIOS_PEDIDOS', 'VALIDADO', 'RECHAZADO', 'RETIRADO') NOT NULL DEFAULT 'SEGUN_FUENTE',\n    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),\n    `actualizadoEn` DATETIME(3) NOT NULL,\n    `eliminadoEn` DATETIME(3) NULL,\n    INDEX `Morfema_grupo_orden_idx`(`grupo`, `orden`),\n    INDEX `Morfema_fichaId_idx`(`fichaId`),\n    PRIMARY KEY (`id`)\n) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
],
}
