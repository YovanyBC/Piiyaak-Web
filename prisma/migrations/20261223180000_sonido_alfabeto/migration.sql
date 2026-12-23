-- Sonidos del alfabeto: grabación y palabra de ejemplo elegida por el equipo.
CREATE TABLE IF NOT EXISTS `SonidoAlfabeto` (
    `id` VARCHAR(16) NOT NULL,
    `audioUrl` VARCHAR(500) NULL,
    `ejemploId` VARCHAR(191) NULL,
    `actualizadoPor` VARCHAR(191) NULL,
    `updatedAt` DATETIME(3) NOT NULL,
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
