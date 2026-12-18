-- Encabezado del diccionario por territorio (título, subtítulo y descripción).
ALTER TABLE `Territorio` ADD COLUMN IF NOT EXISTS `tituloDiccionario` VARCHAR(191) NULL, ADD COLUMN IF NOT EXISTS `subtituloDiccionario` VARCHAR(191) NULL, ADD COLUMN IF NOT EXISTS `descripcionDiccionario` TEXT NULL;
