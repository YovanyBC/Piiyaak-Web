/** Migración 20261230090000_ejemplos_piezas, embebida para aplicarla desde el panel. */
export const MIGRACION_EJEMPLOS_PIEZAS = {
  nombre: "20261230090000_ejemplos_piezas",
  checksum: "d1ae3ec5d927759ac9776207e18caaba9d2526790cda9995c4418e837f8b2de9",
  sentencias: [
    "ALTER TABLE `PiezaFrase` ADD COLUMN IF NOT EXISTS `segmentos` JSON NULL",
    "ALTER TABLE `PiezaFrase` ADD COLUMN IF NOT EXISTS `morfemas` VARCHAR(500) NULL"
],
}
