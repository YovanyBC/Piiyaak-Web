-- Gramática (primera parte): clase de las raíces en la ficha, datos del motor en
-- las formas registradas y catálogo de sufijos y prefijos. Solo agrega.
ALTER TABLE `Ficha` ADD COLUMN IF NOT EXISTS `claseRaiz` ENUM('N', 'VN', 'Q', 'V') NULL;
ALTER TABLE `Ficha` ADD COLUMN IF NOT EXISTS `claseVerbo` ENUM('DESCRIPTIVO', 'ACCION') NULL;
ALTER TABLE `Ficha` ADD COLUMN IF NOT EXISTS `vocalImperfectivo` VARCHAR(191) NULL;
ALTER TABLE `Ficha` ADD COLUMN IF NOT EXISTS `raizLarga` VARCHAR(191) NULL;
ALTER TABLE `Ficha` ADD COLUMN IF NOT EXISTS `lexicoEstado` ENUM('BORRADOR', 'EN_REVISION', 'SEGUN_FUENTE', 'CAMBIOS_PEDIDOS', 'VALIDADO', 'RECHAZADO', 'RETIRADO') NOT NULL DEFAULT 'BORRADOR';
ALTER TABLE `FormaGramatical` ADD COLUMN IF NOT EXISTS `propuestaMotor` VARCHAR(191) NULL;
ALTER TABLE `FormaGramatical` ADD COLUMN IF NOT EXISTS `coincide` BOOLEAN NULL;
ALTER TABLE `FormaGramatical` ADD COLUMN IF NOT EXISTS `fuente` VARCHAR(191) NULL;
ALTER TABLE `FormaGramatical` ADD COLUMN IF NOT EXISTS `creadoPor` VARCHAR(191) NULL;
ALTER TABLE `FormaGramatical` ADD COLUMN IF NOT EXISTS `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);
CREATE TABLE IF NOT EXISTS `Morfema` (
    `id` VARCHAR(191) NOT NULL,
    `forma` VARCHAR(191) NOT NULL,
    `formaCorta` VARCHAR(191) NULL,
    `tipo` VARCHAR(191) NOT NULL DEFAULT 'sufijo',
    `grupo` VARCHAR(191) NOT NULL,
    `rasgo` VARCHAR(191) NOT NULL,
    `significado` VARCHAR(191) NOT NULL,
    `territorioId` VARCHAR(191) NULL,
    `fichaId` VARCHAR(191) NULL,
    `ejemplo` VARCHAR(191) NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,
    `estado` ENUM('BORRADOR', 'EN_REVISION', 'SEGUN_FUENTE', 'CAMBIOS_PEDIDOS', 'VALIDADO', 'RECHAZADO', 'RETIRADO') NOT NULL DEFAULT 'SEGUN_FUENTE',
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoEn` DATETIME(3) NOT NULL,
    `eliminadoEn` DATETIME(3) NULL,
    INDEX `Morfema_grupo_orden_idx`(`grupo`, `orden`),
    INDEX `Morfema_fichaId_idx`(`fichaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
