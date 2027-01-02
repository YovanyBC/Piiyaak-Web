/** Migración 20270102150000_fichas_propuestas, embebida para aplicarla desde el panel. */
export const MIGRACION_FICHAS_PROPUESTAS = {
  nombre: "20270102150000_fichas_propuestas",
  checksum: "d934a0e7b5d5239521f6988b6b973fafcab751bb2c8fe7c22b8bc1e09e2936dd",
  sentencias: [
    "ALTER TABLE `EntradaRecopilada` ADD COLUMN IF NOT EXISTS `categoria` VARCHAR(40) NULL, ADD COLUMN IF NOT EXISTS `otraForma` VARCHAR(191) NULL, ADD COLUMN IF NOT EXISTS `fichaDestino` VARCHAR(191) NULL, ADD COLUMN IF NOT EXISTS `fichaId` VARCHAR(191) NULL",
  ],
}
