-- Ejemplos: piezas de cada palabra (raíz y sufijos), para enlazarlas a fichas y morfemas. Solo agrega.
ALTER TABLE `PiezaFrase` ADD COLUMN IF NOT EXISTS `segmentos` JSON NULL;
ALTER TABLE `PiezaFrase` ADD COLUMN IF NOT EXISTS `morfemas` VARCHAR(500) NULL;
