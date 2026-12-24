-- El id de cada sonido distingue tildes y nasales (aa ≠ ãa, a' ≠ ã'): con la
-- colación por defecto (utf8mb4_unicode_ci) MariaDB las trataba como iguales y
-- la grabación de «aa» se guardaba en «ãa». Colación binaria solo para esta clave.
ALTER TABLE `SonidoAlfabeto` MODIFY `id` VARCHAR(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL;
