-- Modelo por conceptos — fases 1 y 2 (dic-2026). Ver docs/modelo-fichas.md.
-- Migración ADITIVA e IDEMPOTENTE (CREATE TABLE/FOREIGN KEY IF NOT EXISTS,
-- sintaxis de MariaDB como las migraciones anteriores): no toca ninguna tabla
-- existente; `DictionaryWord` sigue siendo la fuente de la web y la app hasta
-- la fase 5. `Escritura.forma` usa COLLATE utf8mb4_bin para que el Nasa Yuwe
-- distinga ũ/u, ç/c (la comparación por defecto las iguala).


-- CreateTable
CREATE TABLE IF NOT EXISTS `Territorio` (
    `id` VARCHAR(191) NOT NULL,
    `nombre` VARCHAR(191) NOT NULL,
    `corto` VARCHAR(191) NOT NULL,
    `lugar` VARCHAR(191) NULL,
    `lugarSub` VARCHAR(191) NULL,
    `variante` VARCHAR(191) NULL,
    `varianteSub` VARCHAR(191) NULL,
    `publico` BOOLEAN NOT NULL DEFAULT false,
    `porcentajeAprobacion` INTEGER NOT NULL DEFAULT 75,
    `minimoVotos` INTEGER NOT NULL DEFAULT 3,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `TerritorioCercano` (
    `territorioId` VARCHAR(191) NOT NULL,
    `cercanoId` VARCHAR(191) NOT NULL,
    `orden` INTEGER NOT NULL,

    PRIMARY KEY (`territorioId`, `cercanoId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `MiembroTerritorio` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `territorioId` VARCHAR(191) NOT NULL,
    `rol` ENUM('COLABORADOR', 'REPRESENTANTE') NOT NULL,
    `elegidoPor` VARCHAR(191) NULL,
    `acta` VARCHAR(191) NULL,
    `desde` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `hasta` DATETIME(3) NULL,

    INDEX `MiembroTerritorio_userId_territorioId_idx`(`userId`, `territorioId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Fuente` (
    `id` VARCHAR(191) NOT NULL,
    `codigo` VARCHAR(191) NOT NULL,
    `nombre` VARCHAR(191) NOT NULL,
    `corto` VARCHAR(191) NOT NULL,
    `tipo` VARCHAR(191) NULL,
    `autor` VARCHAR(191) NULL,
    `anio` INTEGER NULL,
    `territorioId` VARCHAR(191) NULL,
    `url` VARCHAR(191) NULL,
    `licencia` VARCHAR(191) NULL,
    `permisos` TEXT NULL,

    UNIQUE INDEX `Fuente_codigo_key`(`codigo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `CategoriaGramatical` (
    `id` VARCHAR(191) NOT NULL,
    `nombre` VARCHAR(191) NOT NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Tema` (
    `id` VARCHAR(191) NOT NULL,
    `nombre` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `padreId` VARCHAR(191) NULL,

    UNIQUE INDEX `Tema_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Ficha` (
    `id` VARCHAR(191) NOT NULL,
    `codigo` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `categoriaId` VARCHAR(191) NULL,
    `notaCultural` TEXT NULL,
    `prestamoDe` VARCHAR(191) NULL,
    `prestamoLengua` VARCHAR(191) NULL,
    `uso` TEXT NULL,
    `estado` ENUM('BORRADOR', 'EN_REVISION', 'SEGUN_FUENTE', 'CAMBIOS_PEDIDOS', 'VALIDADO', 'RECHAZADO', 'RETIRADO') NOT NULL DEFAULT 'BORRADOR',
    `creadoPor` VARCHAR(191) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoEn` DATETIME(3) NOT NULL,
    `eliminadoEn` DATETIME(3) NULL,

    UNIQUE INDEX `Ficha_codigo_key`(`codigo`),
    UNIQUE INDEX `Ficha_slug_key`(`slug`),
    INDEX `Ficha_estado_eliminadoEn_idx`(`estado`, `eliminadoEn`),
    INDEX `Ficha_actualizadoEn_idx`(`actualizadoEn`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `FichaTema` (
    `fichaId` VARCHAR(191) NOT NULL,
    `temaId` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`fichaId`, `temaId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Glosa` (
    `id` VARCHAR(191) NOT NULL,
    `fichaId` VARCHAR(191) NOT NULL,
    `texto` VARCHAR(191) NOT NULL,
    `textoBusqueda` VARCHAR(191) NOT NULL,
    `principal` BOOLEAN NOT NULL DEFAULT false,
    `nota` VARCHAR(191) NULL,
    `estado` ENUM('BORRADOR', 'EN_REVISION', 'SEGUN_FUENTE', 'CAMBIOS_PEDIDOS', 'VALIDADO', 'RECHAZADO', 'RETIRADO') NOT NULL DEFAULT 'BORRADOR',
    `creadoPor` VARCHAR(191) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoEn` DATETIME(3) NOT NULL,
    `eliminadoEn` DATETIME(3) NULL,

    INDEX `Glosa_textoBusqueda_idx`(`textoBusqueda`),
    INDEX `Glosa_fichaId_idx`(`fichaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Escritura` (
    `id` VARCHAR(191) NOT NULL,
    `codigo` VARCHAR(191) NOT NULL,
    `fichaId` VARCHAR(191) NOT NULL,
    `forma` VARCHAR(191) COLLATE utf8mb4_bin NOT NULL,
    `formaBusqueda` VARCHAR(191) NOT NULL,
    `territorioId` VARCHAR(191) NULL,
    `alfabeto` VARCHAR(191) NOT NULL DEFAULT 'unificado',
    `rasgos` JSON NULL,
    `fuenteId` VARCHAR(191) NULL,
    `origen` ENUM('FUENTE', 'PROPIO', 'COMUNIDAD') NOT NULL DEFAULT 'FUENTE',
    `estado` ENUM('BORRADOR', 'EN_REVISION', 'SEGUN_FUENTE', 'CAMBIOS_PEDIDOS', 'VALIDADO', 'RECHAZADO', 'RETIRADO') NOT NULL DEFAULT 'BORRADOR',
    `principal` BOOLEAN NOT NULL DEFAULT false,
    `creadoPor` VARCHAR(191) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoEn` DATETIME(3) NOT NULL,
    `eliminadoEn` DATETIME(3) NULL,

    UNIQUE INDEX `Escritura_codigo_key`(`codigo`),
    INDEX `Escritura_formaBusqueda_idx`(`formaBusqueda`),
    INDEX `Escritura_fichaId_territorioId_idx`(`fichaId`, `territorioId`),
    INDEX `Escritura_estado_territorioId_idx`(`estado`, `territorioId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `FormaGramatical` (
    `id` VARCHAR(191) NOT NULL,
    `escrituraId` VARCHAR(191) NOT NULL,
    `forma` VARCHAR(191) NOT NULL,
    `significado` VARCHAR(191) NULL,
    `rasgos` JSON NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,
    `estado` ENUM('BORRADOR', 'EN_REVISION', 'SEGUN_FUENTE', 'CAMBIOS_PEDIDOS', 'VALIDADO', 'RECHAZADO', 'RETIRADO') NOT NULL DEFAULT 'BORRADOR',

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Relacion` (
    `fichaId` VARCHAR(191) NOT NULL,
    `relacionadaId` VARCHAR(191) NOT NULL,
    `tipo` ENUM('SINONIMO', 'ANTONIMO', 'DERIVADO', 'PARTE_DE', 'VER_TAMBIEN') NOT NULL,

    PRIMARY KEY (`fichaId`, `relacionadaId`, `tipo`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Persona` (
    `id` VARCHAR(191) NOT NULL,
    `nombre` VARCHAR(191) NOT NULL,
    `pueblo` VARCHAR(191) NULL,
    `rol` VARCHAR(191) NULL,
    `territorioId` VARCHAR(191) NULL,
    `userId` VARCHAR(191) NULL,
    `foto` VARCHAR(191) NULL,

    UNIQUE INDEX `Persona_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Consentimiento` (
    `id` VARCHAR(191) NOT NULL,
    `personaId` VARCHAR(191) NOT NULL,
    `alcance` JSON NOT NULL,
    `otorgadoEn` DATETIME(3) NOT NULL,
    `retiradoEn` DATETIME(3) NULL,
    `documento` VARCHAR(191) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Audio` (
    `id` VARCHAR(191) NOT NULL,
    `escrituraId` VARCHAR(191) NOT NULL,
    `mediaAssetId` VARCHAR(191) NOT NULL,
    `hablanteId` VARCHAR(191) NULL,
    `territorioHablante` VARCHAR(191) NULL,
    `consentimientoId` VARCHAR(191) NULL,
    `esPrueba` BOOLEAN NOT NULL DEFAULT false,
    `nota` VARCHAR(191) NULL,
    `estado` ENUM('BORRADOR', 'EN_REVISION', 'SEGUN_FUENTE', 'CAMBIOS_PEDIDOS', 'VALIDADO', 'RECHAZADO', 'RETIRADO') NOT NULL DEFAULT 'BORRADOR',
    `creadoPor` VARCHAR(191) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoEn` DATETIME(3) NOT NULL,
    `eliminadoEn` DATETIME(3) NULL,

    INDEX `Audio_escrituraId_estado_idx`(`escrituraId`, `estado`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Ilustracion` (
    `id` VARCHAR(191) NOT NULL,
    `fichaId` VARCHAR(191) NOT NULL,
    `mediaAssetId` VARCHAR(191) NOT NULL,
    `autorId` VARCHAR(191) NULL,
    `credito` VARCHAR(191) NULL,
    `licencia` VARCHAR(191) NULL,
    `generadaIa` BOOLEAN NOT NULL DEFAULT false,
    `derechosDeclarados` BOOLEAN NOT NULL DEFAULT false,
    `estado` ENUM('BORRADOR', 'EN_REVISION', 'SEGUN_FUENTE', 'CAMBIOS_PEDIDOS', 'VALIDADO', 'RECHAZADO', 'RETIRADO') NOT NULL DEFAULT 'BORRADOR',
    `creadoPor` VARCHAR(191) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoEn` DATETIME(3) NOT NULL,
    `eliminadoEn` DATETIME(3) NULL,

    INDEX `Ilustracion_fichaId_estado_idx`(`fichaId`, `estado`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Regla` (
    `id` VARCHAR(191) NOT NULL,
    `grupo` VARCHAR(191) NULL,
    `numero` INTEGER NULL,
    `titulo` VARCHAR(191) NOT NULL,
    `cuando` TEXT NULL,
    `queSeHace` TEXT NULL,
    `estado` ENUM('BORRADOR', 'EN_REVISION', 'SEGUN_FUENTE', 'CAMBIOS_PEDIDOS', 'VALIDADO', 'RECHAZADO', 'RETIRADO') NOT NULL DEFAULT 'EN_REVISION',
    `origen` VARCHAR(191) NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `publica` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Ejemplo` (
    `id` VARCHAR(191) NOT NULL,
    `territorioId` VARCHAR(191) NULL,
    `lenta` VARCHAR(191) NOT NULL,
    `rapida` VARCHAR(191) NULL,
    `es` VARCHAR(191) NOT NULL,
    `origen` ENUM('FUENTE', 'PROPIO', 'COMUNIDAD') NOT NULL DEFAULT 'PROPIO',
    `fuenteId` VARCHAR(191) NULL,
    `audioAssetId` VARCHAR(191) NULL,
    `plantilla` VARCHAR(191) NULL,
    `reglasVersion` INTEGER NULL,
    `estado` ENUM('BORRADOR', 'EN_REVISION', 'SEGUN_FUENTE', 'CAMBIOS_PEDIDOS', 'VALIDADO', 'RECHAZADO', 'RETIRADO') NOT NULL DEFAULT 'BORRADOR',
    `creadoPor` VARCHAR(191) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoEn` DATETIME(3) NOT NULL,
    `eliminadoEn` DATETIME(3) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `PiezaFrase` (
    `ejemploId` VARCHAR(191) NOT NULL,
    `orden` INTEGER NOT NULL,
    `texto` VARCHAR(191) NOT NULL,
    `fichaId` VARCHAR(191) NULL,
    `escrituraId` VARCHAR(191) NULL,

    PRIMARY KEY (`ejemploId`, `orden`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Sugerencia` (
    `id` VARCHAR(191) NOT NULL,
    `tipo` ENUM('CREAR', 'CAMBIAR', 'VOLVER_A', 'RETIRAR') NOT NULL,
    `elemento` ENUM('FICHA', 'GLOSA', 'ESCRITURA', 'AUDIO', 'ILUSTRACION', 'EJEMPLO', 'FORMA_GRAMATICAL') NOT NULL,
    `elementoId` VARCHAR(191) NULL,
    `fichaId` VARCHAR(191) NULL,
    `territorioId` VARCHAR(191) NULL,
    `contenido` JSON NOT NULL,
    `baseVersionId` VARCHAR(191) NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `estado` ENUM('ABIERTA', 'CAMBIOS_PEDIDOS', 'APROBADA', 'RECHAZADA', 'SUPERADA', 'RETIRADA_AUTOR') NOT NULL DEFAULT 'ABIERTA',
    `autorId` VARCHAR(191) NOT NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoEn` DATETIME(3) NOT NULL,

    INDEX `Sugerencia_territorioId_estado_creadoEn_idx`(`territorioId`, `estado`, `creadoEn`),
    INDEX `Sugerencia_fichaId_idx`(`fichaId`),
    INDEX `Sugerencia_autorId_idx`(`autorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Version` (
    `id` VARCHAR(191) NOT NULL,
    `elemento` ENUM('FICHA', 'GLOSA', 'ESCRITURA', 'AUDIO', 'ILUSTRACION', 'EJEMPLO', 'FORMA_GRAMATICAL') NOT NULL,
    `elementoId` VARCHAR(191) NOT NULL,
    `numero` INTEGER NOT NULL,
    `datos` JSON NOT NULL,
    `sugerenciaId` VARCHAR(191) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Version_elemento_elementoId_numero_key`(`elemento`, `elementoId`, `numero`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Revision` (
    `id` VARCHAR(191) NOT NULL,
    `sugerenciaId` VARCHAR(191) NOT NULL,
    `versionSugerencia` INTEGER NOT NULL,
    `territorioId` VARCHAR(191) NULL,
    `userId` VARCHAR(191) NOT NULL,
    `decision` ENUM('APROBAR', 'PEDIR_CAMBIOS', 'RECHAZAR') NOT NULL,
    `comentario` TEXT NULL,
    `tallerId` VARCHAR(191) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Revision_sugerenciaId_versionSugerencia_userId_key`(`sugerenciaId`, `versionSugerencia`, `userId`),
    INDEX `Revision_territorioId_creadoEn_idx`(`territorioId`, `creadoEn`),
    INDEX `Revision_userId_creadoEn_idx`(`userId`, `creadoEn`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `Taller` (
    `id` VARCHAR(191) NOT NULL,
    `territorioId` VARCHAR(191) NOT NULL,
    `fecha` DATETIME(3) NOT NULL,
    `lugar` VARCHAR(191) NULL,
    `moderadorId` VARCHAR(191) NULL,
    `acta` TEXT NULL,
    `grabacionAssetId` VARCHAR(191) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Taller_territorioId_fecha_idx`(`territorioId`, `fecha`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `TallerAsistente` (
    `tallerId` VARCHAR(191) NOT NULL,
    `personaId` VARCHAR(191) NOT NULL,
    `papel` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`tallerId`, `personaId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `TallerFicha` (
    `tallerId` VARCHAR(191) NOT NULL,
    `fichaId` VARCHAR(191) NOT NULL,
    `orden` INTEGER NOT NULL,
    `notasHistoria` TEXT NULL,
    `audioAcordadoId` VARCHAR(191) NULL,
    `escrituraPropuesta` VARCHAR(191) NULL,
    `resultado` ENUM('CONSENSO', 'SIN_CONSENSO', 'APLAZADA') NULL,
    `motivo` TEXT NULL,
    `preguntasAbiertas` TEXT NULL,
    `retomarConFichaId` VARCHAR(191) NULL,
    `sugerenciaId` VARCHAR(191) NULL,

    PRIMARY KEY (`tallerId`, `fichaId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `SolicitudBorrado` (
    `id` VARCHAR(191) NOT NULL,
    `tipo` ENUM('FICHA', 'GLOSA', 'ESCRITURA', 'AUDIO', 'ILUSTRACION', 'EJEMPLO', 'FORMA_GRAMATICAL') NOT NULL,
    `elementoId` VARCHAR(191) NOT NULL,
    `pedidoPor` VARCHAR(191) NOT NULL,
    `motivo` TEXT NULL,
    `aprobaciones` JSON NOT NULL,
    `resueltaEn` DATETIME(3) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SolicitudBorrado_tipo_elementoId_idx`(`tipo`, `elementoId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `FichaPublicada` (
    `fichaId` VARCHAR(191) NOT NULL,
    `datos` JSON NOT NULL,
    `actualizadoEn` DATETIME(3) NOT NULL,

    INDEX `FichaPublicada_actualizadoEn_idx`(`actualizadoEn`),
    PRIMARY KEY (`fichaId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey (idempotente en MariaDB)
ALTER TABLE `TerritorioCercano` ADD CONSTRAINT `TerritorioCercano_territorioId_fkey` FOREIGN KEY IF NOT EXISTS (`territorioId`) REFERENCES `Territorio`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `TerritorioCercano` ADD CONSTRAINT `TerritorioCercano_cercanoId_fkey` FOREIGN KEY IF NOT EXISTS (`cercanoId`) REFERENCES `Territorio`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `MiembroTerritorio` ADD CONSTRAINT `MiembroTerritorio_territorioId_fkey` FOREIGN KEY IF NOT EXISTS (`territorioId`) REFERENCES `Territorio`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Tema` ADD CONSTRAINT `Tema_padreId_fkey` FOREIGN KEY IF NOT EXISTS (`padreId`) REFERENCES `Tema`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `Ficha` ADD CONSTRAINT `Ficha_categoriaId_fkey` FOREIGN KEY IF NOT EXISTS (`categoriaId`) REFERENCES `CategoriaGramatical`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `FichaTema` ADD CONSTRAINT `FichaTema_fichaId_fkey` FOREIGN KEY IF NOT EXISTS (`fichaId`) REFERENCES `Ficha`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `FichaTema` ADD CONSTRAINT `FichaTema_temaId_fkey` FOREIGN KEY IF NOT EXISTS (`temaId`) REFERENCES `Tema`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Glosa` ADD CONSTRAINT `Glosa_fichaId_fkey` FOREIGN KEY IF NOT EXISTS (`fichaId`) REFERENCES `Ficha`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `Escritura` ADD CONSTRAINT `Escritura_fichaId_fkey` FOREIGN KEY IF NOT EXISTS (`fichaId`) REFERENCES `Ficha`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `Escritura` ADD CONSTRAINT `Escritura_territorioId_fkey` FOREIGN KEY IF NOT EXISTS (`territorioId`) REFERENCES `Territorio`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `Escritura` ADD CONSTRAINT `Escritura_fuenteId_fkey` FOREIGN KEY IF NOT EXISTS (`fuenteId`) REFERENCES `Fuente`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `FormaGramatical` ADD CONSTRAINT `FormaGramatical_escrituraId_fkey` FOREIGN KEY IF NOT EXISTS (`escrituraId`) REFERENCES `Escritura`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `Relacion` ADD CONSTRAINT `Relacion_fichaId_fkey` FOREIGN KEY IF NOT EXISTS (`fichaId`) REFERENCES `Ficha`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `Relacion` ADD CONSTRAINT `Relacion_relacionadaId_fkey` FOREIGN KEY IF NOT EXISTS (`relacionadaId`) REFERENCES `Ficha`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `Consentimiento` ADD CONSTRAINT `Consentimiento_personaId_fkey` FOREIGN KEY IF NOT EXISTS (`personaId`) REFERENCES `Persona`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Audio` ADD CONSTRAINT `Audio_escrituraId_fkey` FOREIGN KEY IF NOT EXISTS (`escrituraId`) REFERENCES `Escritura`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `Audio` ADD CONSTRAINT `Audio_hablanteId_fkey` FOREIGN KEY IF NOT EXISTS (`hablanteId`) REFERENCES `Persona`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `Audio` ADD CONSTRAINT `Audio_consentimientoId_fkey` FOREIGN KEY IF NOT EXISTS (`consentimientoId`) REFERENCES `Consentimiento`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `Ilustracion` ADD CONSTRAINT `Ilustracion_fichaId_fkey` FOREIGN KEY IF NOT EXISTS (`fichaId`) REFERENCES `Ficha`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `Ilustracion` ADD CONSTRAINT `Ilustracion_autorId_fkey` FOREIGN KEY IF NOT EXISTS (`autorId`) REFERENCES `Persona`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `PiezaFrase` ADD CONSTRAINT `PiezaFrase_ejemploId_fkey` FOREIGN KEY IF NOT EXISTS (`ejemploId`) REFERENCES `Ejemplo`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `PiezaFrase` ADD CONSTRAINT `PiezaFrase_fichaId_fkey` FOREIGN KEY IF NOT EXISTS (`fichaId`) REFERENCES `Ficha`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `PiezaFrase` ADD CONSTRAINT `PiezaFrase_escrituraId_fkey` FOREIGN KEY IF NOT EXISTS (`escrituraId`) REFERENCES `Escritura`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `Revision` ADD CONSTRAINT `Revision_sugerenciaId_fkey` FOREIGN KEY IF NOT EXISTS (`sugerenciaId`) REFERENCES `Sugerencia`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `Revision` ADD CONSTRAINT `Revision_tallerId_fkey` FOREIGN KEY IF NOT EXISTS (`tallerId`) REFERENCES `Taller`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `TallerAsistente` ADD CONSTRAINT `TallerAsistente_tallerId_fkey` FOREIGN KEY IF NOT EXISTS (`tallerId`) REFERENCES `Taller`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `TallerFicha` ADD CONSTRAINT `TallerFicha_tallerId_fkey` FOREIGN KEY IF NOT EXISTS (`tallerId`) REFERENCES `Taller`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `FichaPublicada` ADD CONSTRAINT `FichaPublicada_fichaId_fkey` FOREIGN KEY IF NOT EXISTS (`fichaId`) REFERENCES `Ficha`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
