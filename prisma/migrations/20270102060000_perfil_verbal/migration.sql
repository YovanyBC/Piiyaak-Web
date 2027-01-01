-- Terminaciones de los verbos por territorio, para editarlas desde el panel. Solo agrega una tabla.
CREATE TABLE IF NOT EXISTS `PerfilVerbal` (
    `territorioId` VARCHAR(191) NOT NULL,
    `estado` ENUM('EN_USO', 'PLANTILLA') NOT NULL DEFAULT 'PLANTILLA',
    `heredaDe` VARCHAR(191) NULL,
    `cambios` JSON NOT NULL,
    `editadoPor` VARCHAR(191) NULL,
    `actualizadoEn` DATETIME(3) NOT NULL,
    PRIMARY KEY (`territorioId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
