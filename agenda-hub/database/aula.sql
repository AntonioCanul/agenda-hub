-- Aula de cada curso: lecciones, recursos, foro, notas, progreso y calificaciones.
-- Puedes ejecutarlo más de una vez.

USE `agenda_hub`;
SET NAMES utf8mb4;

INSERT IGNORE INTO `materias` (`clave`, `nombre`, `creditos`, `semestre_sugerido`) VALUES
('AEF1052', 'Probabilidad y Estadística', 5, 3);

CREATE TABLE IF NOT EXISTS `lecciones` (
  `id_leccion` INT AUTO_INCREMENT PRIMARY KEY,
  `id_curso` INT NOT NULL,
  `numero` INT NOT NULL,
  `titulo` VARCHAR(150) NOT NULL,
  `resumen` VARCHAR(500) DEFAULT NULL,
  `formula` VARCHAR(200) DEFAULT NULL,
  `puntos` VARCHAR(300) DEFAULT NULL,
  `duracion` VARCHAR(8) NOT NULL DEFAULT '08:00',
  UNIQUE KEY `uk_curso_numero` (`id_curso`, `numero`),
  FOREIGN KEY (`id_curso`) REFERENCES `cursos`(`id_curso`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `recursos` (
  `id_recurso` INT AUTO_INCREMENT PRIMARY KEY,
  `id_leccion` INT NOT NULL,
  `tipo` ENUM('video', 'pdf', 'ejercicio', 'cuestionario') NOT NULL,
  `titulo` VARCHAR(150) NOT NULL,
  `detalle` VARCHAR(2000) DEFAULT NULL,
  `extra` VARCHAR(20) DEFAULT NULL,
  `archivo_guardado` VARCHAR(80) DEFAULT NULL,
  `orden` INT NOT NULL DEFAULT 1,
  FOREIGN KEY (`id_leccion`) REFERENCES `lecciones`(`id_leccion`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @columna_archivo = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE()
     AND TABLE_NAME = 'recursos'
     AND COLUMN_NAME = 'archivo_guardado'
);
SET @sql_archivo = IF(
  @columna_archivo = 0,
  'ALTER TABLE `recursos` ADD COLUMN `archivo_guardado` VARCHAR(80) DEFAULT NULL AFTER `extra`',
  'SELECT 1'
);
PREPARE stmt_archivo FROM @sql_archivo;
EXECUTE stmt_archivo;
DEALLOCATE PREPARE stmt_archivo;

CREATE TABLE IF NOT EXISTS `preguntas` (
  `id_pregunta` INT AUTO_INCREMENT PRIMARY KEY,
  `id_leccion` INT NOT NULL,
  `enunciado` VARCHAR(300) NOT NULL,
  `opcion_a` VARCHAR(200) NOT NULL,
  `opcion_b` VARCHAR(200) NOT NULL,
  `opcion_c` VARCHAR(200) NOT NULL,
  `correcta` CHAR(1) NOT NULL,
  FOREIGN KEY (`id_leccion`) REFERENCES `lecciones`(`id_leccion`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_correcta` CHECK (`correcta` IN ('a', 'b', 'c'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `progreso_leccion` (
  `id_usuario` INT NOT NULL,
  `id_leccion` INT NOT NULL,
  `completada` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id_usuario`, `id_leccion`),
  FOREIGN KEY (`id_usuario`) REFERENCES `usuarios`(`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`id_leccion`) REFERENCES `lecciones`(`id_leccion`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `calificaciones` (
  `id_calificacion` INT AUTO_INCREMENT PRIMARY KEY,
  `id_usuario` INT NOT NULL,
  `id_leccion` INT NOT NULL,
  `puntaje` TINYINT NOT NULL,
  `fecha` DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_usuario_leccion` (`id_usuario`, `id_leccion`),
  FOREIGN KEY (`id_usuario`) REFERENCES `usuarios`(`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`id_leccion`) REFERENCES `lecciones`(`id_leccion`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notas_leccion` (
  `id_usuario` INT NOT NULL,
  `id_leccion` INT NOT NULL,
  `texto` VARCHAR(2000) NOT NULL,
  PRIMARY KEY (`id_usuario`, `id_leccion`),
  FOREIGN KEY (`id_usuario`) REFERENCES `usuarios`(`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`id_leccion`) REFERENCES `lecciones`(`id_leccion`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `foro` (
  `id_foro` INT AUTO_INCREMENT PRIMARY KEY,
  `id_curso` INT NOT NULL,
  `id_autor` INT NOT NULL,
  `titulo` VARCHAR(120) NOT NULL,
  `contenido` VARCHAR(2000) NOT NULL,
  `fecha_envio` DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`id_curso`) REFERENCES `cursos`(`id_curso`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`id_autor`) REFERENCES `usuarios`(`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
