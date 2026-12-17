/**
 * Copia embebida de prisma/migrations/20261217120000_territorio_identidad
 * (la prueba verifica que coincide con el archivo). Solo agrega columnas.
 */
export const MIGRACION_TERRITORIOS = {
  nombre: "20261217120000_territorio_identidad",
  checksum: "56b3dfd4359ee53627828ba24f602b4ad196df741f7f37770c0382357e8d452c",
  sentencias: [
    "ALTER TABLE `Territorio` ADD COLUMN IF NOT EXISTS `nombreNasa` VARCHAR(191) NULL, ADD COLUMN IF NOT EXISTS `nombreOficial` VARCHAR(191) NULL, ADD COLUMN IF NOT EXISTS `otrosNombres` JSON NULL, ADD COLUMN IF NOT EXISTS `notaNombre` TEXT NULL, ADD COLUMN IF NOT EXISTS `municipio` VARCHAR(191) NULL, ADD COLUMN IF NOT EXISTS `departamento` VARCHAR(191) NULL, ADD COLUMN IF NOT EXISTS `descripcion` TEXT NULL",
  ],
}
