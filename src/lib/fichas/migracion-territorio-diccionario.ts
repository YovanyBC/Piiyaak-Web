/**
 * Copia embebida de prisma/migrations/20261218120000_territorio_diccionario
 * (la prueba verifica que coincide con el archivo). Solo agrega columnas.
 */
export const MIGRACION_TERRITORIO_DICCIONARIO = {
  nombre: "20261218120000_territorio_diccionario",
  checksum: "fd595ccaf252b8f6eec49a073d56df0e02b11fc85bfdc042ebacaa0372d538bd",
  sentencias: [
    "ALTER TABLE `Territorio` ADD COLUMN IF NOT EXISTS `tituloDiccionario` VARCHAR(191) NULL, ADD COLUMN IF NOT EXISTS `subtituloDiccionario` VARCHAR(191) NULL, ADD COLUMN IF NOT EXISTS `descripcionDiccionario` TEXT NULL",
  ],
}
