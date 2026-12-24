/** Migración 20261224150000_sonido_alfabeto_bin, embebida para aplicarla desde el panel. */
export const MIGRACION_SONIDO_BIN = {
  nombre: "20261224150000_sonido_alfabeto_bin",
  checksum: "1becca67e547a5c849452d2808c9938747fab4d6d92efba8d47ca789c3cb5c25",
  sentencias: ["ALTER TABLE `SonidoAlfabeto` MODIFY `id` VARCHAR(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL"],
}
