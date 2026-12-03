-- =====================================================================
-- Esquema base de EVA (base de datos gestionthuv)
-- Generado el 2026-11-30 desde la base real (MariaDB 10.4), solo estructura.
--
-- NO edites este archivo a mano y NO lo ejecutes directo en una base con datos.
-- Lo usa la migracion 2026_11_30_000001_esquema_base_gestionthuv.php, que:
--   * crea solo las tablas que falten (CREATE TABLE IF NOT EXISTS)
--   * agrega solo las columnas que falten en tablas existentes
--   * nunca borra, vacia ni modifica nada que ya exista
-- Para cambios futuros de estructura, crea una migracion nueva.
-- =====================================================================
CREATE TABLE IF NOT EXISTS `acciones` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `usuario_id` int(11) DEFAULT NULL,
  `modulo_id` int(11) DEFAULT NULL,
  `leer` tinyint(1) DEFAULT 1,
  `insertar` tinyint(1) DEFAULT 1,
  `editar` tinyint(1) DEFAULT 1,
  `eliminar` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `modulo_id` (`modulo_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `administradors` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(191) DEFAULT NULL,
  `nombre` varchar(191) DEFAULT NULL,
  `descripcion` text DEFAULT NULL,
  `codigo` varchar(191) DEFAULT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `estado` varchar(191) NOT NULL DEFAULT 'activo',
  `tipo` varchar(191) DEFAULT NULL,
  `valor` decimal(10,2) DEFAULT NULL,
  `fecha` date DEFAULT NULL,
  `observaciones` text DEFAULT NULL,
  `usuario_id` bigint(20) unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `archivos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(250) DEFAULT NULL,
  `status` tinyint(4) DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `areas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  `servicio_id` int(11) DEFAULT NULL,
  `centro_id` int(11) DEFAULT NULL,
  `piso_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `servicio_id` (`servicio_id`),
  KEY `centro_id` (`centro_id`),
  KEY `piso_id` (`piso_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `avances_correctivos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `description` text DEFAULT NULL,
  `date` date DEFAULT NULL,
  `file` varchar(100) DEFAULT NULL,
  `title` varchar(100) DEFAULT NULL,
  `correctivo_general_id` int(11) DEFAULT NULL,
  `usuario_id` int(11) DEFAULT NULL,
  `orden_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `correctivo_general_id` (`correctivo_general_id`),
  KEY `orden_id` (`orden_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `bajas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `fecha_baja` date DEFAULT NULL,
  `archivo` text CHARACTER SET utf8 COLLATE utf8_spanish2_ci DEFAULT NULL,
  `descripcion` text DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `cache` (
  `key` varchar(255) NOT NULL,
  `value` mediumtext NOT NULL,
  `expiration` int(11) NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `cache_locks` (
  `key` varchar(255) NOT NULL,
  `owner` varchar(255) NOT NULL,
  `expiration` int(11) NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `calibracion` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `description` varchar(100) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `status` int(11) NOT NULL DEFAULT 1,
  `equipo_id` int(11) DEFAULT NULL,
  `file` varchar(200) DEFAULT NULL,
  `fecha_calibracion` date DEFAULT NULL,
  `fecha_programada` date DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `calibracion_ind` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `description` varchar(100) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `equipo_id` int(11) DEFAULT NULL,
  `file` varchar(200) DEFAULT NULL,
  `fecha_calibracion` date DEFAULT NULL,
  `fecha_programada` date DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `cambios_cronograma` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `created_at` datetime DEFAULT current_timestamp(),
  `usuario_id` int(11) DEFAULT NULL,
  `cambio` text DEFAULT NULL,
  `planes_mantenimientos_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `planes_mantenimientos_id` (`planes_mantenimientos_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `cambios_hdv` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `descripcion` text NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `usuario_id` int(11) NOT NULL,
  `equipo_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `equipo_id` (`equipo_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish2_ci;
CREATE TABLE IF NOT EXISTS `cambios_ubicaciones` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `created_at` datetime DEFAULT current_timestamp(),
  `servicio_origen_id` int(11) DEFAULT 0,
  `servicio_destino_id` int(11) DEFAULT 0,
  `equipo_id` int(11) DEFAULT NULL,
  `area_origen_id` int(11) DEFAULT 0,
  `area_destino_id` int(11) DEFAULT 0,
  `usuario_id` int(11) DEFAULT NULL,
  `sede_origen_id` int(11) NOT NULL,
  `sede_destino_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `servicio_origen_id` (`servicio_origen_id`),
  KEY `servicio_destino_id` (`servicio_destino_id`),
  KEY `area_origen_id` (`area_origen_id`),
  KEY `area_destino_id` (`area_destino_id`),
  KEY `sede_origen_id` (`sede_origen_id`),
  KEY `sede_destino_id` (`sede_destino_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `cbiomedica` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `centros` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `code` varchar(100) DEFAULT NULL,
  `name` varchar(250) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `status` int(11) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `codificacion_cierres` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(150) DEFAULT NULL COMMENT 'La necesidad corresponde a que se necesita para reparar el equipo',
  `code` varchar(10) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `status` int(11) DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=MyISAM DEFAULT CHARSET=utf32 COLLATE=utf32_spanish_ci;
CREATE TABLE IF NOT EXISTS `codificacion_diagnosticos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(150) DEFAULT NULL COMMENT 'La necesidad corresponde a que se necesita para reparar el equipo',
  `code` varchar(10) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `status` int(11) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf32 COLLATE=utf32_spanish_ci;
CREATE TABLE IF NOT EXISTS `consultas_guias_rapidas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `guia_id` int(11) NOT NULL,
  `date` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `contacto` (
  `name` varchar(100) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `telefono` varchar(100) DEFAULT NULL,
  `tcontacto_id` int(11) NOT NULL,
  `created_at` datetime NOT NULL,
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `status` int(11) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  KEY `tcontacto_id` (`tcontacto_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `contingencias` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `fecha` date DEFAULT NULL,
  `observacion` text DEFAULT NULL,
  `file` varchar(100) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `equipo_id` int(11) NOT NULL,
  `usuario_id` int(11) NOT NULL,
  `estado_id` int(11) NOT NULL DEFAULT 1,
  `fecha_cierre` date DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`),
  KEY `usuario_id` (`usuario_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `correctivos_generales` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `created_at` datetime DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `equipo_id` int(11) DEFAULT NULL,
  `file` varchar(200) DEFAULT NULL,
  `file_orden` varchar(100) DEFAULT NULL,
  `orden` text DEFAULT NULL,
  `fecha_inicio` text DEFAULT NULL,
  `code_orden` varchar(100) DEFAULT NULL,
  `diagnostico` text DEFAULT NULL,
  `code_diagnostico` varchar(100) DEFAULT NULL,
  `fecha_diagnostico` text DEFAULT NULL,
  `description` text DEFAULT NULL,
  `code` varchar(100) DEFAULT NULL,
  `fecha_mantenimiento` text DEFAULT NULL,
  `repuesto_pendiente` varchar(10) DEFAULT 'no',
  `repuesto_id` varchar(100) DEFAULT NULL,
  `cierre_id` int(11) DEFAULT 14,
  `tipo_falla_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`),
  KEY `cierre_id` (`cierre_id`),
  KEY `tipo_falla_id` (`tipo_falla_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `correctivos_generales_archivos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `file` varchar(100) DEFAULT NULL,
  `correctivo_general_id` int(11) DEFAULT NULL,
  `titulo` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `correctivos_generales_archivos_ind` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `file` varchar(100) DEFAULT NULL,
  `correctivo_general_id` int(11) DEFAULT NULL,
  `titulo` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `correctivos_generales_ind` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `description` text DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `equipo_id` int(11) DEFAULT NULL,
  `file` varchar(200) DEFAULT NULL,
  `fecha_mantenimiento` date DEFAULT NULL,
  `code` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `criesgo` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `criesgos` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `nivel` varchar(50) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `empresas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(200) NOT NULL,
  `estado` varchar(200) NOT NULL DEFAULT 'true',
  `area` varchar(200) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `equipo_archivo` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `equipo_id` int(11) DEFAULT NULL,
  `archivo_id` int(11) DEFAULT NULL,
  `vinculo` varchar(100) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `otro` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`,`archivo_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `equipo_contacto` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `contacto_id` int(11) DEFAULT NULL,
  `equipo_id` int(11) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`),
  KEY `equipo_contacto_ibfk_2` (`contacto_id`),
  KEY `contacto_id` (`contacto_id`,`equipo_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `equipo_especificacion` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `especificacion_id` int(11) DEFAULT NULL,
  `equipo_id` int(11) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `status` int(11) NOT NULL DEFAULT 1,
  `valor` text DEFAULT NULL,
  `file` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`),
  KEY `equipo_contacto_ibfk_2` (`especificacion_id`),
  KEY `especificacion_id` (`especificacion_id`,`equipo_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `equipo_repuestos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `equipo_id` int(11) DEFAULT NULL,
  `repuesto_id` int(11) DEFAULT NULL,
  `correctivo_general_id` int(11) NOT NULL,
  `cantidad_entregada` int(11) DEFAULT NULL,
  `fecha` varchar(100) CHARACTER SET utf8 COLLATE utf8_spanish2_ci DEFAULT NULL,
  `file` varchar(100) DEFAULT NULL,
  `observacion` text DEFAULT NULL,
  `usuario_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`),
  KEY `repuesto_id` (`repuesto_id`),
  KEY `correctivo_general_id` (`correctivo_general_id`),
  KEY `usuario_id` (`usuario_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `equipos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `image` text DEFAULT NULL,
  `code` varchar(100) DEFAULT NULL,
  `name` text DEFAULT NULL,
  `descripcion` text DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `marca` text DEFAULT NULL,
  `modelo` text DEFAULT NULL,
  `serial` text DEFAULT NULL,
  `invima` text DEFAULT NULL,
  `fecha_ad` date DEFAULT NULL,
  `servicio_id` int(11) NOT NULL,
  `sede_id` int(11) DEFAULT NULL,
  `fuente_id` int(11) NOT NULL,
  `tecnologia_id` int(11) NOT NULL,
  `frecuencia_id` int(11) NOT NULL,
  `cbiomedica_id` int(11) NOT NULL,
  `criesgo_id` int(11) NOT NULL,
  `tadquisicion_id` int(11) NOT NULL,
  `invima_id` int(11) NOT NULL,
  `orden_compra_id` int(11) NOT NULL,
  `baja_id` int(11) NOT NULL,
  `file` text DEFAULT NULL,
  `fecha_instalacion` date DEFAULT NULL,
  `vida_util` varchar(100) DEFAULT NULL,
  `observacion` text DEFAULT NULL,
  `fecha` varchar(100) DEFAULT NULL,
  `v1` varchar(100) DEFAULT NULL,
  `v2` varchar(100) DEFAULT NULL,
  `v3` varchar(100) DEFAULT NULL,
  `fecha_cambio` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `fecha_mantenimiento` text DEFAULT NULL,
  `estado_mantenimiento` int(11) NOT NULL DEFAULT 0,
  `costo` varchar(100) DEFAULT NULL,
  `plan` varchar(100) DEFAULT NULL,
  `garantia` varchar(100) DEFAULT NULL,
  `estadoequipo_id` int(11) NOT NULL,
  `archivo_invima` varchar(250) DEFAULT NULL,
  `manual` varchar(250) DEFAULT NULL,
  `plano` text DEFAULT NULL,
  `necesidad_id` int(11) DEFAULT NULL,
  `fecha_vencimiento_garantia` text DEFAULT NULL,
  `fecha_acta_recibo` text DEFAULT NULL,
  `fecha_inicio_operacion` text DEFAULT NULL,
  `fecha_fabricacion` text DEFAULT NULL,
  `accesorios` text DEFAULT NULL,
  `verificacion_inventario` varchar(10) DEFAULT 'NO',
  `propiedad` varchar(60) DEFAULT NULL,
  `propietario_id` int(11) NOT NULL,
  `otros` text DEFAULT NULL,
  `fecha_recepcion_almacen` text DEFAULT NULL,
  `activo_comodato` varchar(100) DEFAULT NULL,
  `movilidad` varchar(100) DEFAULT NULL,
  `codigo_antiguo` varchar(100) DEFAULT NULL,
  `evaluacion_desempenio` varchar(100) DEFAULT NULL,
  `periodicidad` varchar(100) DEFAULT 'ANUAL',
  `calibracion` varchar(100) DEFAULT NULL,
  `repuesto_pendiente` varchar(10) DEFAULT 'no',
  `area_id` int(11) NOT NULL,
  `tipo_id` int(11) NOT NULL,
  `guia_id` int(11) NOT NULL,
  `manual_id` int(11) NOT NULL,
  `localizacion_actual` text DEFAULT NULL,
  `disponibilidad_id` int(11) NOT NULL,
  `registro_sanitario` varchar(255) DEFAULT NULL,
  `numero_invima` varchar(255) DEFAULT NULL,
  `fecha_vencimiento_invima` date DEFAULT NULL,
  `estado_invima` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fuente_id` (`fuente_id`),
  KEY `tecnologia_id` (`tecnologia_id`),
  KEY `frecuencia_id` (`frecuencia_id`),
  KEY `cbiomedica_id` (`cbiomedica_id`),
  KEY `criesgo_id` (`criesgo_id`),
  KEY `tadquisicion_id` (`tadquisicion_id`),
  KEY `servicio_id` (`servicio_id`),
  KEY `estadoequipo_id` (`estadoequipo_id`),
  KEY `invima_id` (`invima_id`),
  KEY `orden_compra_id` (`orden_compra_id`),
  KEY `baja_id` (`baja_id`),
  KEY `area_id` (`area_id`),
  KEY `estado_mantenimiento` (`estado_mantenimiento`),
  KEY `tipo_id` (`tipo_id`),
  KEY `guia_id` (`guia_id`),
  KEY `manual_id` (`manual_id`),
  KEY `disponibilidad_id` (`disponibilidad_id`),
  KEY `propietario_id` (`propietario_id`),
  KEY `idx_equipos_sede_id` (`sede_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `equipos_bajas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `equipo_id` int(11) DEFAULT NULL,
  `baja_id` int(11) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `baja_id` (`baja_id`),
  KEY `equipo_id` (`equipo_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `equipos_excluidos_guias` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(150) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `equipos_indicador` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `cantidad` int(11) NOT NULL,
  `fecha` datetime NOT NULL DEFAULT current_timestamp(),
  `cantidad_sede_norte` int(11) DEFAULT NULL,
  `cantidad_sede_principal` int(11) DEFAULT NULL,
  `cantidad_sede_principal_activos` int(11) DEFAULT NULL,
  `cantidad_sede_norte_activos` int(11) DEFAULT NULL,
  `cantidad_sede_principal_fuera_de_servicio` int(11) DEFAULT NULL,
  `cantidad_sede_norte_fuera_de_servicio` int(11) DEFAULT NULL,
  `cantidad_sede_principal_baja` int(11) DEFAULT NULL,
  `cantidad_sede_norte_baja` int(11) DEFAULT NULL,
  `cantidad_sede_principal_pendiente_baja` int(11) DEFAULT NULL,
  `cantidad_sede_norte_pendiente_baja` int(11) DEFAULT NULL,
  `cantidad_sede_principal_repuesto_pendiente_activos` int(11) DEFAULT NULL,
  `cantidad_sede_norte_repuesto_pendiente_activos` int(11) DEFAULT NULL,
  `cantidad_sede_principal_repuesto_pendiente_fuera_de_servicio` int(11) DEFAULT NULL,
  `cantidad_sede_norte_repuesto_pendiente_fuera_de_servicio` int(11) DEFAULT NULL,
  `cantidad_sede_principal_pendiente_entregar` int(11) DEFAULT NULL,
  `cantidad_sede_norte_pendiente_entregar` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `equipos_industriales` (
  `id_equipos` int(11) NOT NULL AUTO_INCREMENT,
  `imagen` text NOT NULL,
  `nombre` text NOT NULL,
  `marca` text NOT NULL,
  `serial` text NOT NULL,
  `modelo` text NOT NULL,
  `codigo_inventario` varchar(100) NOT NULL,
  `servicio_id` int(11) NOT NULL,
  `periodicidad_id` varchar(100) NOT NULL,
  `archivo` text NOT NULL,
  `tension` text NOT NULL,
  `corriente` text NOT NULL,
  `potencia` text NOT NULL,
  `piso_id` varchar(100) NOT NULL,
  `temperatura` text NOT NULL,
  `estado` int(11) DEFAULT 1,
  `fecha_mantenimiento` date NOT NULL,
  PRIMARY KEY (`id_equipos`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `equipos_manuales` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `equipo_id` int(11) NOT NULL,
  `manual_id` int(11) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `especificacion` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `estadoequipos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  `status` int(11) DEFAULT 1,
  `tipoestado_id` int(11) NOT NULL,
  `color` varchar(30) DEFAULT NULL,
  `description` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `tipoestado_id` (`tipoestado_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
CREATE TABLE IF NOT EXISTS `estados` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `descripcion` varchar(45) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
CREATE TABLE IF NOT EXISTS `estados_excluidos_guias` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `estadoequipo_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `estadoequipo_id` (`estadoequipo_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish2_ci;
CREATE TABLE IF NOT EXISTS `estadosm` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `value` int(11) DEFAULT NULL,
  `name` varchar(100) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish2_ci;
CREATE TABLE IF NOT EXISTS `frecuenciam` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `fuenteal` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `guias_rapidas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  `file` varchar(100) DEFAULT NULL,
  `estado` int(11) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `guias_rapidas_indicador` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `equipos_total` int(11) NOT NULL,
  `eguipos_guia` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `invimas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `invima` varchar(100) DEFAULT NULL,
  `file` varchar(100) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `status` int(11) DEFAULT 1,
  `titulo` text DEFAULT NULL,
  `marcas` text DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `listado_industriales` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish2_ci;
CREATE TABLE IF NOT EXISTS `mantenimiento` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `description` varchar(100) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `equipo_id` int(11) DEFAULT NULL,
  `file` varchar(200) DEFAULT NULL,
  `fecha_mantenimiento` date DEFAULT NULL,
  `fecha_programada` date DEFAULT NULL,
  `repuesto_pendiente` varchar(10) DEFAULT 'no',
  `repuesto_id` varchar(100) DEFAULT NULL,
  `observacion` text DEFAULT NULL,
  `proveedor_mantenimiento_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`),
  KEY `proveedor_mantenimiento_id` (`proveedor_mantenimiento_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `mantenimiento_ind` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `description` varchar(100) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `equipo_id` int(11) DEFAULT NULL,
  `file` varchar(200) DEFAULT NULL,
  `fecha_mantenimiento` date DEFAULT NULL,
  `fecha_programada` date DEFAULT NULL,
  `fecha_ad` date DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `manuales` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `status` int(11) NOT NULL DEFAULT 1,
  `descripcion` text DEFAULT NULL,
  `fecha` datetime NOT NULL DEFAULT current_timestamp(),
  `url` text DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci COMMENT='Manuales, para relacionar con cuales se cuenta';
CREATE TABLE IF NOT EXISTS `marcas` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `materiales` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `codigo` varchar(50) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `descripcion` text DEFAULT NULL,
  `cantidad` int(11) DEFAULT 0,
  `precio_unitario` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
CREATE TABLE IF NOT EXISTS `menus` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(45) NOT NULL,
  `link` varchar(100) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
CREATE TABLE IF NOT EXISTS `modelos` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `marca_id` bigint(20) unsigned DEFAULT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `modelos_marca_id_foreign` (`marca_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `modulos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `movimientos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `description` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `accion` varchar(100) DEFAULT NULL,
  `cantidad` int(11) DEFAULT NULL,
  `usuario_id` int(11) DEFAULT NULL,
  `razon` text DEFAULT NULL,
  `repuesto_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `usuario_id` (`usuario_id`,`repuesto_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf32 COLLATE=utf32_spanish_ci;
CREATE TABLE IF NOT EXISTS `observaciones` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `description` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `equipo_id` int(11) DEFAULT NULL,
  `file` varchar(200) DEFAULT NULL,
  `usuario_id` int(11) DEFAULT NULL,
  `repuesto_id` text DEFAULT NULL,
  `repuesto_pendiente` varchar(20) DEFAULT 'no',
  `preventivo_id` int(11) NOT NULL,
  `fecha_nota` date DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `preventivo_id` (`preventivo_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf32 COLLATE=utf32_spanish_ci;
CREATE TABLE IF NOT EXISTS `observaciones_archivos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `observacion_id` int(11) NOT NULL,
  `titulo` varchar(100) DEFAULT NULL,
  `file` varchar(100) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `ordenes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `descripcion` longtext DEFAULT NULL COMMENT 'Descripcion del problema',
  `asunto` text DEFAULT NULL,
  `servicio_id` int(11) NOT NULL COMMENT 'Ubicación equipo',
  `reportante_id` int(11) NOT NULL COMMENT 'Información del reportante',
  `empresa_id` int(11) DEFAULT NULL,
  `asignado_id` int(11) DEFAULT NULL,
  `asignador_id` int(11) DEFAULT NULL,
  `estado_id` int(11) NOT NULL DEFAULT 1,
  `cierre_active` varchar(100) DEFAULT NULL,
  `code` varchar(100) DEFAULT NULL,
  `fecha_inicio` datetime DEFAULT current_timestamp() COMMENT 'Fecha de creación del Reporte',
  `fecha_diagnostico` datetime DEFAULT NULL COMMENT 'Fecha de asignación del reporte',
  `fecha_fin` datetime DEFAULT NULL COMMENT 'Fecha de cierre',
  `reparacion` longtext DEFAULT NULL COMMENT 'Trabajo realizado',
  `tecnico_id` int(11) NOT NULL COMMENT 'Tecnico asignado',
  `tecnico_otros` text DEFAULT NULL,
  `nombre_equipo` varchar(45) DEFAULT NULL,
  `modelo_equipo` varchar(45) DEFAULT NULL,
  `serie_equipo` varchar(45) DEFAULT NULL,
  `codigo_equipo` varchar(45) DEFAULT NULL,
  `diagnostico` longtext DEFAULT NULL,
  `campo_test` varchar(45) DEFAULT NULL,
  `subproceso_id` int(11) DEFAULT NULL,
  `fecha_asignacion_usuario` datetime DEFAULT NULL,
  `fecha_asignacion_cierre` datetime DEFAULT NULL,
  `fecha_asignacion` datetime DEFAULT NULL,
  `tecnico_cierre` int(11) DEFAULT NULL,
  `tecnico_diagnostico` int(11) DEFAULT NULL,
  `equipo_id` int(11) DEFAULT NULL,
  `image` varchar(200) DEFAULT NULL,
  `diagnostico_id` int(11) DEFAULT NULL,
  `cierre_id` int(11) DEFAULT NULL,
  `file_diagnostico` varchar(100) DEFAULT NULL,
  `file_cierre` varchar(100) DEFAULT NULL,
  `fecha_solicitud_repuesto` date DEFAULT NULL,
  `fecha_recepcion_repuesto` date DEFAULT NULL,
  `marca_equipo` varchar(250) DEFAULT NULL,
  `prioridad` varchar(20) DEFAULT NULL,
  `criticidad` tinyint(4) DEFAULT NULL COMMENT 'Nivel heredado del servicio al crear el ticket. NULL = sin plazo (anterior al sistema de prioridad)',
  `subcategoria_mantenimiento_id` int(11) DEFAULT NULL,
  `tipo_mantenimiento_id` int(11) DEFAULT NULL,
  `repuesto_pendiente` text DEFAULT NULL,
  `repuesto_pendiente_condicion` varchar(10) DEFAULT NULL,
  `repuestos_usados` text DEFAULT NULL,
  `centro_costo` int(11) DEFAULT NULL,
  `nombre_reportante` text DEFAULT NULL,
  `tecnico_cierre_text` varchar(250) DEFAULT NULL,
  `tecnico_diagnostico_text` varchar(250) DEFAULT NULL,
  `retro_diagnostico` varchar(250) DEFAULT NULL,
  `retro_cierre` varchar(250) DEFAULT NULL,
  `area_id` int(11) DEFAULT NULL,
  `electrico` varchar(20) NOT NULL,
  `mecanico` varchar(20) NOT NULL,
  `locativo` varchar(20) NOT NULL,
  `usuario_final_id` int(11) NOT NULL,
  `trabajo_id` int(11) NOT NULL,
  `listado_industrial_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`),
  KEY `tecnico_id` (`tecnico_id`),
  KEY `servicio_id` (`servicio_id`),
  KEY `reportante_id` (`reportante_id`),
  KEY `estado_id` (`estado_id`),
  KEY `tecnico_cierre` (`tecnico_cierre`),
  KEY `asignado_id` (`asignado_id`),
  KEY `cierre_id` (`cierre_id`),
  KEY `tecnico_diagnostico` (`tecnico_diagnostico`),
  KEY `centro_costo` (`centro_costo`),
  KEY `subproceso_id` (`subproceso_id`),
  KEY `diagnostico_id` (`diagnostico_id`),
  KEY `area_id` (`area_id`),
  KEY `usuario_final_id` (`usuario_final_id`),
  KEY `trabajo_id` (`trabajo_id`),
  KEY `listado_industrial_id` (`listado_industrial_id`),
  KEY `idx_ordenes_criticidad` (`criticidad`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
CREATE TABLE IF NOT EXISTS `ordenes_compra` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `orden` varchar(100) NOT NULL DEFAULT 'NULL',
  `file` varchar(100) NOT NULL DEFAULT 'NULL',
  `fecha` date DEFAULT NULL,
  `status` int(11) DEFAULT 1,
  `proveedor_id` int(11) DEFAULT NULL,
  `tipo_compra_id` int(11) DEFAULT NULL,
  `secop_id` varchar(255) DEFAULT NULL,
  `url_secop` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `proveedor_id` (`proveedor_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `paises` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(150) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `periodos_garantias` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf32 COLLATE=utf32_spanish_ci;
CREATE TABLE IF NOT EXISTS `permisos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `menu_id` int(11) NOT NULL,
  `rol_id` int(11) NOT NULL,
  `read` int(11) NOT NULL,
  `insert` int(11) NOT NULL,
  `update` int(11) NOT NULL,
  `delete` int(11) NOT NULL,
  `asignar` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `rol_id` (`rol_id`),
  KEY `menu_id` (`menu_id`),
  KEY `rol_id_2` (`rol_id`),
  KEY `menu_id_2` (`menu_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
CREATE TABLE IF NOT EXISTS `personal_access_tokens` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tokenable_type` varchar(255) NOT NULL,
  `tokenable_id` bigint(20) unsigned NOT NULL,
  `name` varchar(255) NOT NULL,
  `token` varchar(64) NOT NULL,
  `abilities` text DEFAULT NULL,
  `last_used_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
  KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`,`tokenable_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `pisos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(200) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `planes_mantenimientos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `equipo_id` int(11) NOT NULL,
  `anio` int(11) NOT NULL,
  `mes1` varchar(100) DEFAULT NULL,
  `mes2` varchar(100) DEFAULT NULL,
  `mes3` varchar(1000) DEFAULT NULL,
  `responsable` text DEFAULT NULL,
  `actividad` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `usuario_id` int(11) DEFAULT NULL,
  `frecuencia_id` int(11) NOT NULL DEFAULT 4,
  PRIMARY KEY (`id`),
  KEY `equipo_id` (`equipo_id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `frecuencia_id` (`frecuencia_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `procesos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(45) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
CREATE TABLE IF NOT EXISTS `propietarios` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` text NOT NULL,
  `logo` varchar(50) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish2_ci;
CREATE TABLE IF NOT EXISTS `proveedores_mantenimiento` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish2_ci;
CREATE TABLE IF NOT EXISTS `pruebas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `texto` text DEFAULT NULL,
  `fecha` date DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `registros_invima` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `numero_registro` varchar(255) DEFAULT NULL,
  `nombre_comercial` varchar(255) DEFAULT NULL,
  `fabricante` varchar(255) DEFAULT NULL,
  `importador` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `archivo_pdf` varchar(255) DEFAULT NULL,
  `fecha_vencimiento` date DEFAULT NULL,
  `estado` varchar(50) DEFAULT NULL,
  `observaciones` text DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `repuestos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(250) DEFAULT NULL,
  `cantidad` int(11) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `code` varchar(100) DEFAULT NULL,
  `status` int(11) DEFAULT 1,
  `precio` decimal(10,0) DEFAULT NULL,
  `grupo` varchar(10) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf32 COLLATE=utf32_spanish_ci;
CREATE TABLE IF NOT EXISTS `repuestos_pendientes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` text NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `correctivo_general_id` int(11) DEFAULT NULL,
  `preventivo_id` int(11) DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `observacion_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `repuestos_ti` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` text DEFAULT NULL,
  `fecha_solicitud_repuesto` date DEFAULT NULL,
  `fecha_recepcion` date DEFAULT NULL,
  `orden_id` int(11) DEFAULT NULL,
  `used` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `orden_id` (`orden_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf32 COLLATE=utf32_spanish_ci;
CREATE TABLE IF NOT EXISTS `riesgos_incluidos_guias` (
  `id` int(11) NOT NULL,
  `criesgo_id` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish2_ci;
CREATE TABLE IF NOT EXISTS `roles` (
  `id` int(11) NOT NULL,
  `nombre` varchar(45) DEFAULT NULL,
  `descripcion` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre_UNIQUE` (`nombre`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
CREATE TABLE IF NOT EXISTS `sedes` (
  `id` int(11) NOT NULL,
  `name` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `servicios` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `code` varchar(255) DEFAULT NULL,
  `name` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `piso_id` int(11) DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `zona_id` int(11) DEFAULT 1,
  `centro_id` int(11) DEFAULT NULL,
  `sede_id` int(11) DEFAULT 1,
  `criticidad` tinyint(4) NOT NULL DEFAULT 4 COMMENT '1 muy alta, 2 alta, 3 media, 4 baja (matriz de criticidad)',
  `grupo_habilitacion` varchar(80) DEFAULT NULL COMMENT 'Grupo de habilitacion (Resolucion 3100) del que sale la criticidad',
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  KEY `piso_id` (`piso_id`),
  KEY `zona_id` (`zona_id`),
  KEY `centro_id` (`centro_id`),
  KEY `sede_id` (`sede_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `servicios2` (
  `id` int(11) NOT NULL,
  `code` varchar(255) DEFAULT NULL,
  `name` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `piso_id` int(11) DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `zona_id` int(11) DEFAULT 1,
  `centro_id` int(11) DEFAULT NULL,
  `sede_id` int(11) DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  KEY `piso_id` (`piso_id`),
  KEY `zona_id` (`zona_id`),
  KEY `centro_id` (`centro_id`),
  KEY `sede_id` (`sede_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `servicios_industriales` (
  `id` int(11) NOT NULL,
  `code` varchar(255) DEFAULT NULL,
  `name` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `piso_id` int(11) DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `zona_id` int(11) DEFAULT NULL,
  `centro_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `sessions` (
  `id` varchar(255) NOT NULL,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `payload` longtext NOT NULL,
  `last_activity` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `sessions_user_id_index` (`user_id`),
  KEY `sessions_last_activity_index` (`last_activity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `subprocesos` (
  `id` int(11) NOT NULL,
  `nombre` varchar(45) NOT NULL,
  `proceso_id` int(11) DEFAULT NULL,
  `status` int(11) DEFAULT 1,
  PRIMARY KEY (`id`),
  KEY `proceso_id` (`proceso_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
CREATE TABLE IF NOT EXISTS `tadquisicion` (
  `id` int(11) NOT NULL,
  `name` varchar(100) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `tcontacto` (
  `id` int(11) NOT NULL,
  `description` varchar(100) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `tecnicos` (
  `id` int(11) NOT NULL,
  `name` varchar(150) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `trabajo_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `trabajo_id` (`trabajo_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish2_ci;
CREATE TABLE IF NOT EXISTS `tecnologiap` (
  `id` int(11) NOT NULL,
  `name` varchar(100) DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `tipos` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `tipos_compra` (
  `id` int(11) NOT NULL,
  `tipo_compra` varchar(100) DEFAULT NULL,
  `status` int(11) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `tipos_estados` (
  `id` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish2_ci COMMENT='Cual es el tipo de estado actual de los equipos';
CREATE TABLE IF NOT EXISTS `tipos_fallas` (
  `id` int(11) NOT NULL,
  `name` varchar(200) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `status` int(11) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
CREATE TABLE IF NOT EXISTS `tipos_mantenimientos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `codigo` varchar(100) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `aplica_industrial` tinyint(1) NOT NULL DEFAULT 1,
  `aplica_infraestructura` tinyint(1) NOT NULL DEFAULT 1,
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `id_padre` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_padre` (`id_padre`)
) ENGINE=MyISAM DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;
CREATE TABLE IF NOT EXISTS `trabajos` (
  `id` int(11) NOT NULL,
  `name` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish2_ci;
CREATE TABLE IF NOT EXISTS `ubicaciones` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `area_id` bigint(20) unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `ubicaciones_area_id_foreign` (`area_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `usuarios` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) CHARACTER SET utf8 COLLATE utf8_general_ci DEFAULT NULL,
  `apellido` varchar(100) CHARACTER SET utf8 COLLATE utf8_general_ci DEFAULT NULL,
  `telefono` varchar(20) CHARACTER SET utf8 COLLATE utf8_general_ci DEFAULT NULL,
  `email` varchar(100) CHARACTER SET utf8 COLLATE utf8_general_ci DEFAULT NULL,
  `username` varchar(45) CHARACTER SET utf8 COLLATE utf8_general_ci DEFAULT NULL,
  `password` varchar(100) CHARACTER SET utf8 COLLATE utf8_general_ci DEFAULT '10470c3b4b1fed12c3baac014be15fac67c6e815',
  `rol_id` int(11) DEFAULT 4,
  `estado` tinyint(4) DEFAULT 1,
  `servicio_id` int(11) DEFAULT NULL,
  `centro_id` varchar(100) CHARACTER SET utf8 COLLATE utf8_general_ci DEFAULT NULL,
  `code` text CHARACTER SET utf8 COLLATE utf8_general_ci DEFAULT NULL,
  `active` varchar(20) CHARACTER SET utf8 COLLATE utf8_general_ci DEFAULT NULL,
  `fecha_registro` timestamp NULL DEFAULT current_timestamp(),
  `id_empresa` int(11) DEFAULT 0,
  `sede_id` varchar(10) CHARACTER SET utf8 COLLATE utf8_general_ci DEFAULT '1',
  `zona_id` int(11) DEFAULT NULL,
  `anio_plan` int(11) DEFAULT 2023,
  PRIMARY KEY (`id`),
  UNIQUE KEY `username_UNIQUE` (`username`),
  UNIQUE KEY `email_UNIQUE` (`email`),
  KEY `fk_rol_usuarios_idx` (`rol_id`),
  KEY `centro_id` (`centro_id`),
  KEY `servicio_id` (`servicio_id`),
  KEY `zona_id` (`zona_id`),
  KEY `sede_id` (`sede_id`),
  KEY `id_empresa` (`id_empresa`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci COMMENT='This is the user entity';
CREATE TABLE IF NOT EXISTS `usuarios_zonas` (
  `id` int(11) NOT NULL,
  `zona_id` int(11) DEFAULT NULL,
  `usuario_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `zona_id` (`zona_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
CREATE TABLE IF NOT EXISTS `vigencias_mantenimiento` (
  `id` int(11) NOT NULL,
  `anio` int(11) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish2_ci;
CREATE TABLE IF NOT EXISTS `zonas` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
