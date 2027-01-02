-- Fichas propuestas a partir de las recopilaciones: categoría, otra forma posible y la ficha donde quedó. Solo agrega columnas.
ALTER TABLE `EntradaRecopilada` ADD COLUMN IF NOT EXISTS `categoria` VARCHAR(40) NULL, ADD COLUMN IF NOT EXISTS `otraForma` VARCHAR(191) NULL, ADD COLUMN IF NOT EXISTS `fichaDestino` VARCHAR(191) NULL, ADD COLUMN IF NOT EXISTS `fichaId` VARCHAR(191) NULL;
