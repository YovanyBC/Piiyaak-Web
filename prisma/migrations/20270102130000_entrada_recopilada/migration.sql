-- Palabras recopiladas de otros diccionarios y aplicaciones, para revisarlas antes de llevarlas a una ficha. Solo agrega una tabla.
CREATE TABLE IF NOT EXISTS `EntradaRecopilada` (
    `id` VARCHAR(191) NOT NULL,
    `recopilacion` VARCHAR(40) NOT NULL,
    `numero` INTEGER NOT NULL,
    `territorioId` VARCHAR(191) NULL,
    `tema` VARCHAR(80) NULL,
    `forma` VARCHAR(191) NOT NULL,
    `espanol` VARCHAR(500) NOT NULL,
    `ejemplo` TEXT NULL,
    `referencia` VARCHAR(191) NULL,
    `audioUrl` VARCHAR(500) NULL,
    `fotoUrl` VARCHAR(500) NULL,
    `dudosa` BOOLEAN NOT NULL DEFAULT false,
    `decision` VARCHAR(20) NULL,
    `nota` TEXT NULL,
    `revisadaPor` VARCHAR(191) NULL,
    `actualizadoEn` DATETIME(3) NOT NULL,
    UNIQUE INDEX `EntradaRecopilada_recopilacion_numero_key`(`recopilacion`, `numero`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
