-- Migración para bases ya creadas con agenda_hub.sql anterior.
-- Puedes ejecutarlo más de una vez.

USE `agenda_hub`;
SET NAMES utf8mb4;

SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tutores_perfiles' AND COLUMN_NAME = 'destacado'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE tutores_perfiles ADD COLUMN destacado TINYINT(1) NOT NULL DEFAULT 0 AFTER biografia',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS `cursos` (
  `id_curso` INT AUTO_INCREMENT PRIMARY KEY,
  `id_tutor` INT NOT NULL,
  `id_materia` INT DEFAULT NULL,
  `titulo` VARCHAR(150) NOT NULL,
  `descripcion` TEXT DEFAULT NULL,
  `modalidad` ENUM('presencial', 'online', 'hibrida') NOT NULL DEFAULT 'presencial',
  `cupo_maximo` INT NOT NULL DEFAULT 20,
  `estado` ENUM('publicado', 'cerrado') NOT NULL DEFAULT 'publicado',
  `fecha_inicio` DATE DEFAULT NULL,
  `fecha_creacion` DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`id_tutor`) REFERENCES `usuarios`(`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`id_materia`) REFERENCES `materias`(`id_materia`) ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX `idx_curso_catalogo` (`estado`, `id_tutor`),
  CONSTRAINT `chk_cupo` CHECK (`cupo_maximo` BETWEEN 1 AND 200)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `inscripciones` (
  `id_inscripcion` INT AUTO_INCREMENT PRIMARY KEY,
  `id_curso` INT NOT NULL,
  `id_estudiante` INT NOT NULL,
  `estado` ENUM('activa', 'cancelada') NOT NULL DEFAULT 'activa',
  `fecha_inscripcion` DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_curso_estudiante` (`id_curso`, `id_estudiante`),
  FOREIGN KEY (`id_curso`) REFERENCES `cursos`(`id_curso`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`id_estudiante`) REFERENCES `usuarios`(`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `mensajes_curso` (
  `id_mensaje` INT AUTO_INCREMENT PRIMARY KEY,
  `id_curso` INT NOT NULL,
  `id_autor` INT NOT NULL,
  `contenido` VARCHAR(2000) NOT NULL,
  `fecha_envio` DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`id_curso`) REFERENCES `cursos`(`id_curso`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`id_autor`) REFERENCES `usuarios`(`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_chat_curso` (`id_curso`, `id_mensaje`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
