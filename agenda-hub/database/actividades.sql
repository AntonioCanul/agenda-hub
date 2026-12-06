-- Actividades que crea el maestro y evaluaciones con entrega del alumno.
-- Puedes ejecutarlo más de una vez.

USE `agenda_hub`;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `actividades` (
  `id_actividad` INT AUTO_INCREMENT PRIMARY KEY,
  `id_curso` INT NOT NULL,
  `id_leccion` INT DEFAULT NULL,
  `titulo` VARCHAR(150) NOT NULL,
  `descripcion` VARCHAR(2000) NOT NULL,
  `fecha_entrega` DATE DEFAULT NULL,
  `fecha_creacion` DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`id_curso`) REFERENCES `cursos`(`id_curso`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`id_leccion`) REFERENCES `lecciones`(`id_leccion`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `entregas` (
  `id_entrega` INT AUTO_INCREMENT PRIMARY KEY,
  `id_actividad` INT NOT NULL,
  `id_estudiante` INT NOT NULL,
  `comentario` VARCHAR(1000) DEFAULT NULL,
  `nombre_archivo` VARCHAR(180) NOT NULL,
  `archivo_guardado` VARCHAR(80) NOT NULL,
  `fecha_envio` DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_actividad_alumno` (`id_actividad`, `id_estudiante`),
  FOREIGN KEY (`id_actividad`) REFERENCES `actividades`(`id_actividad`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`id_estudiante`) REFERENCES `usuarios`(`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `evaluaciones` (
  `id_evaluacion` INT AUTO_INCREMENT PRIMARY KEY,
  `id_curso` INT NOT NULL,
  `id_leccion` INT DEFAULT NULL,
  `titulo` VARCHAR(150) NOT NULL,
  `descripcion` VARCHAR(1000) DEFAULT NULL,
  `fecha_creacion` DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`id_curso`) REFERENCES `cursos`(`id_curso`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`id_leccion`) REFERENCES `lecciones`(`id_leccion`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `preguntas_eval` (
  `id_pregunta` INT AUTO_INCREMENT PRIMARY KEY,
  `id_evaluacion` INT NOT NULL,
  `enunciado` VARCHAR(300) NOT NULL,
  `opcion_a` VARCHAR(200) NOT NULL,
  `opcion_b` VARCHAR(200) NOT NULL,
  `opcion_c` VARCHAR(200) NOT NULL,
  `correcta` CHAR(1) NOT NULL,
  FOREIGN KEY (`id_evaluacion`) REFERENCES `evaluaciones`(`id_evaluacion`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_correcta_eval` CHECK (`correcta` IN ('a', 'b', 'c'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `intentos_eval` (
  `id_intento` INT AUTO_INCREMENT PRIMARY KEY,
  `id_evaluacion` INT NOT NULL,
  `id_usuario` INT NOT NULL,
  `puntaje` TINYINT NOT NULL,
  `fecha` DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_eval_usuario` (`id_evaluacion`, `id_usuario`),
  FOREIGN KEY (`id_evaluacion`) REFERENCES `evaluaciones`(`id_evaluacion`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`id_usuario`) REFERENCES `usuarios`(`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
