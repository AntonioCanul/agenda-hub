-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 11-12-2026 a las 01:55:27
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `agenda_hub`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `actividades`
--

CREATE TABLE `actividades` (
  `id_actividad` int(11) NOT NULL,
  `id_curso` int(11) NOT NULL,
  `id_leccion` int(11) DEFAULT NULL,
  `titulo` varchar(150) NOT NULL,
  `descripcion` varchar(2000) NOT NULL,
  `fecha_entrega` date DEFAULT NULL,
  `nombre_archivo` varchar(180) DEFAULT NULL,
  `archivo_guardado` varchar(255) DEFAULT NULL,
  `fecha_creacion` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `calificaciones`
--

CREATE TABLE `calificaciones` (
  `id_calificacion` int(11) NOT NULL,
  `id_usuario` int(11) NOT NULL,
  `id_leccion` int(11) NOT NULL,
  `puntaje` tinyint(4) NOT NULL,
  `fecha` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `calificaciones`
--

INSERT INTO `calificaciones` (`id_calificacion`, `id_usuario`, `id_leccion`, `puntaje`, `fecha`) VALUES
(1, 6, 1, 0, '2026-12-10 13:50:07'),
(2, 5, 1, 100, '2026-12-10 15:54:40');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `categorias_servicio`
--

CREATE TABLE `categorias_servicio` (
  `id_categoria` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `descripcion` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `categorias_servicio`
--

INSERT INTO `categorias_servicio` (`id_categoria`, `nombre`, `descripcion`) VALUES
(1, 'Tutorías Académicas', 'Asesorías sobre materias y temas del plan de estudio TecNM'),
(2, 'Servicios Escolares', 'Trámites administrativos y consultas de oficina'),
(3, 'Orientación Psicopedagógica', 'Apoyo profesional y acompañamiento estudiantil'),
(4, 'Biblioteca', 'Consultas y préstamo de material');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `citas`
--

CREATE TABLE `citas` (
  `id_cita` int(11) NOT NULL,
  `id_estudiante` int(11) NOT NULL,
  `id_tutor` int(11) NOT NULL,
  `id_servicio` int(11) NOT NULL,
  `fecha_cita` date NOT NULL,
  `hora_inicio` time NOT NULL,
  `hora_fin` time NOT NULL,
  `estado` enum('pendiente','confirmada','rechazada','completada','cancelada') NOT NULL DEFAULT 'pendiente',
  `notas_estudiante` text DEFAULT NULL,
  `notas_tutor` text DEFAULT NULL,
  `fecha_creacion` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `cursos`
--

CREATE TABLE `cursos` (
  `id_curso` int(11) NOT NULL,
  `id_tutor` int(11) NOT NULL,
  `id_materia` int(11) DEFAULT NULL,
  `titulo` varchar(150) NOT NULL,
  `descripcion` text DEFAULT NULL,
  `modalidad` enum('presencial','online','hibrida') NOT NULL DEFAULT 'presencial',
  `cupo_maximo` int(11) NOT NULL DEFAULT 20,
  `estado` enum('publicado','borrador','cerrado') NOT NULL DEFAULT 'publicado',
  `fecha_inicio` date DEFAULT NULL,
  `fecha_creacion` datetime DEFAULT current_timestamp()
) ;

--
-- Volcado de datos para la tabla `cursos`
--

INSERT INTO `cursos` (`id_curso`, `id_tutor`, `id_materia`, `titulo`, `descripcion`, `modalidad`, `cupo_maximo`, `estado`, `fecha_inicio`, `fecha_creacion`) VALUES
(1, 1, 1, 'Cálculo diferencial en grupo', 'Límites, derivadas y problemas de aplicación. Cupo reducido para resolver dudas en clase.', 'presencial', 12, 'publicado', '2026-12-17', '2026-12-10 13:31:44'),
(2, 2, 10, 'Estructuras de datos', 'Listas, pilas, colas y árboles, con ejercicios en cada sesión.', 'online', 8, 'publicado', '2026-12-24', '2026-12-10 13:31:44'),
(3, 5, 22, 'Matemáticas: introducción a la estadística', 'De los datos crudos a la media, la mediana y la moda, con práctica en cada clase.', 'online', 30, 'publicado', '2026-12-17', '2026-12-10 13:39:34'),
(4, 1, 4, 'Álgebra lineal aplicada', 'Sistemas de ecuaciones, matrices y vectores con ejemplos de ingeniería.', 'presencial', 20, 'publicado', '2026-12-17', '2026-12-10 13:39:34'),
(5, 2, 6, 'Programación orientada a objetos', 'Clases, objetos y herencia con ejercicios cortos.', 'online', 20, 'publicado', '2026-12-17', '2026-12-10 13:39:34'),
(6, 2, 16, 'Fundamentos de bases de datos', 'Tablas, llaves y consultas SQL básicas.', 'hibrida', 20, 'publicado', '2026-12-17', '2026-12-10 13:39:34');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `entregas`
--

CREATE TABLE `entregas` (
  `id_entrega` int(11) NOT NULL,
  `id_actividad` int(11) NOT NULL,
  `id_estudiante` int(11) NOT NULL,
  `comentario` varchar(1000) DEFAULT NULL,
  `nombre_archivo` varchar(180) NOT NULL,
  `archivo_guardado` varchar(80) NOT NULL,
  `fecha_envio` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `evaluaciones`
--

CREATE TABLE `evaluaciones` (
  `id_evaluacion` int(11) NOT NULL,
  `id_curso` int(11) NOT NULL,
  `id_leccion` int(11) DEFAULT NULL,
  `titulo` varchar(150) NOT NULL,
  `descripcion` varchar(1000) DEFAULT NULL,
  `fecha_creacion` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `foro`
--

CREATE TABLE `foro` (
  `id_foro` int(11) NOT NULL,
  `id_curso` int(11) NOT NULL,
  `id_autor` int(11) NOT NULL,
  `titulo` varchar(120) NOT NULL,
  `contenido` varchar(2000) NOT NULL,
  `fecha_envio` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `foro`
--

INSERT INTO `foro` (`id_foro`, `id_curso`, `id_autor`, `titulo`, `contenido`, `fecha_envio`) VALUES
(1, 3, 6, 'Duda de la tarea 1', '¿El ejercicio 3 se entrega antes del viernes?', '2026-12-10 13:39:34');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `horarios_disponibilidad`
--

CREATE TABLE `horarios_disponibilidad` (
  `id_horario` int(11) NOT NULL,
  `id_tutor` int(11) NOT NULL,
  `dia_semana` enum('Lunes','Martes','Miercoles','Jueves','Viernes','Sabado') DEFAULT NULL,
  `fecha_especifica` date DEFAULT NULL,
  `hora_inicio` time NOT NULL,
  `hora_fin` time NOT NULL,
  `es_bloqueo` tinyint(1) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `horarios_disponibilidad`
--

INSERT INTO `horarios_disponibilidad` (`id_horario`, `id_tutor`, `dia_semana`, `fecha_especifica`, `hora_inicio`, `hora_fin`, `es_bloqueo`) VALUES
(1, 1, 'Lunes', NULL, '10:00:00', '14:00:00', 0),
(2, 1, 'Miercoles', NULL, '10:00:00', '14:00:00', 0),
(4, 2, 'Martes', NULL, '16:00:00', '19:00:00', 0),
(5, 2, 'Jueves', NULL, '16:00:00', '19:00:00', 0);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `inscripciones`
--

CREATE TABLE `inscripciones` (
  `id_inscripcion` int(11) NOT NULL,
  `id_curso` int(11) NOT NULL,
  `id_estudiante` int(11) NOT NULL,
  `estado` enum('activa','cancelada') NOT NULL DEFAULT 'activa',
  `fecha_inscripcion` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `inscripciones`
--

INSERT INTO `inscripciones` (`id_inscripcion`, `id_curso`, `id_estudiante`, `estado`, `fecha_inscripcion`) VALUES
(1, 1, 3, 'activa', '2026-12-10 13:31:44'),
(2, 3, 6, 'activa', '2026-12-10 13:39:34'),
(3, 3, 7, 'activa', '2026-12-10 13:39:34'),
(4, 1, 8, 'activa', '2026-12-10 13:39:34'),
(5, 2, 9, 'activa', '2026-12-10 13:39:34'),
(6, 2, 10, 'activa', '2026-12-10 13:39:34'),
(7, 4, 11, 'activa', '2026-12-10 13:39:34'),
(8, 4, 12, 'activa', '2026-12-10 13:39:34'),
(9, 5, 13, 'activa', '2026-12-10 13:39:34'),
(10, 5, 14, 'activa', '2026-12-10 13:39:34'),
(11, 6, 15, 'activa', '2026-12-10 13:39:34'),
(12, 6, 16, 'activa', '2026-12-10 13:39:34'),
(13, 4, 6, 'cancelada', '2026-12-10 17:46:50');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `intentos_eval`
--

CREATE TABLE `intentos_eval` (
  `id_intento` int(11) NOT NULL,
  `id_evaluacion` int(11) NOT NULL,
  `id_usuario` int(11) NOT NULL,
  `puntaje` tinyint(4) NOT NULL,
  `fecha` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `lecciones`
--

CREATE TABLE `lecciones` (
  `id_leccion` int(11) NOT NULL,
  `id_curso` int(11) NOT NULL,
  `numero` int(11) NOT NULL,
  `titulo` varchar(150) NOT NULL,
  `resumen` varchar(500) DEFAULT NULL,
  `formula` varchar(200) DEFAULT NULL,
  `puntos` varchar(300) DEFAULT NULL,
  `duracion` varchar(8) NOT NULL DEFAULT '08:00'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `lecciones`
--

INSERT INTO `lecciones` (`id_leccion`, `id_curso`, `numero`, `titulo`, `resumen`, `formula`, `puntos`, `duracion`) VALUES
(1, 3, 1, 'Conceptos básicos', 'Población, muestra y tipos de variable.', 'n = tamaño de la muestra', 'Población|Muestra|Variable', '09:20'),
(2, 3, 2, 'Medidas de tendencia central', 'Media, mediana y moda con datos pares e impares.', 'x̄ = Σ xᵢ / n', 'Media|Mediana|Moda', '12:34'),
(3, 3, 3, 'Medidas de dispersión', 'Rango, varianza y desviación estándar.', 's = √[ Σ(xᵢ − x̄)² / (n − 1) ]', 'Rango|Varianza|Desviación', '11:05'),
(4, 3, 4, 'Gráficas y distribución', 'Histograma y la forma de campana.', 'f = frecuencia', 'Histograma|Simetría|Sesgo', '10:40'),
(5, 1, 1, 'Límites', 'Qué es acercarse a un valor.', 'lim x→a f(x) = L', 'Izquierda|Derecha|Continuidad', '10:00'),
(6, 1, 2, 'La derivada', 'Pendiente de la recta tangente.', 'f′(x) = lim h→0 [f(x+h) − f(x)] / h', 'Pendiente|Tangente|Razón de cambio', '13:10'),
(7, 1, 3, 'Reglas de derivación', 'Suma, producto y cadena.', '(f·g)′ = f′g + fg′', 'Suma|Producto|Cadena', '12:00'),
(8, 2, 1, 'Listas', 'Nodos, enlace al siguiente y recorrido.', 'nodo → siguiente', 'Nodo|Enlace|Recorrido', '09:40'),
(9, 2, 2, 'Pilas y colas', 'LIFO y FIFO.', 'push / pop', 'Pila|Cola|Tope', '08:50'),
(10, 2, 3, 'Árboles', 'Raíz, hijos y recorridos.', 'altura = niveles − 1', 'Raíz|Hoja|Inorden', '14:15'),
(11, 4, 1, 'Sistemas de ecuaciones', 'Dos ecuaciones, una solución.', 'ax + by = c', 'Intersección|Única|Infinitas', '09:10'),
(12, 4, 2, 'Matrices', 'Suma y multiplicación.', 'C = A · B', 'Fila|Columna|Orden', '11:30'),
(13, 4, 3, 'Vectores', 'Magnitud y dirección.', '|v| = √(x² + y²)', 'Magnitud|Dirección|Suma', '08:20'),
(14, 5, 1, 'Clases y objetos', 'El molde y las instancias.', 'clase → objetos', 'Clase|Objeto|Atributo', '10:25'),
(15, 5, 2, 'Encapsulación', 'Ocultar el estado.', 'get / set', 'Privado|Público|Método', '09:00'),
(16, 5, 3, 'Herencia', 'Reutilizar y especializar.', 'clase Hija extends Base', 'Base|Hija|Sobrescribir', '12:45'),
(17, 6, 1, 'Tablas y llaves', 'Filas, columnas y la llave primaria.', 'PK identifica la fila', 'Tabla|Fila|Llave', '08:40'),
(18, 6, 2, 'Consultas SQL', 'Filtrar con SELECT y WHERE.', 'SELECT columnas FROM tabla WHERE condición', 'SELECT|WHERE|ORDER BY', '13:00'),
(19, 6, 3, 'Relaciones', 'Uno a muchos con llave foránea.', 'FK → PK', 'Foránea|Uno a muchos|Integridad', '10:10');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `materias`
--

CREATE TABLE `materias` (
  `id_materia` int(11) NOT NULL,
  `clave` varchar(15) NOT NULL,
  `nombre` varchar(150) NOT NULL,
  `creditos` int(11) NOT NULL DEFAULT 5,
  `semestre_sugerido` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `materias`
--

INSERT INTO `materias` (`id_materia`, `clave`, `nombre`, `creditos`, `semestre_sugerido`) VALUES
(1, 'ACF0901', 'Cálculo Diferencial', 5, 1),
(2, 'AED1285', 'Fundamentos de Programación', 5, 1),
(3, 'AEF1041', 'Matemáticas Discretas', 5, 1),
(4, 'ACF0903', 'Álgebra Lineal', 5, 1),
(5, 'ACF0902', 'Cálculo Integral', 5, 2),
(6, 'AED1286', 'Programación Orientada a Objetos', 5, 2),
(7, 'AEC1008', 'Contabilidad Financiera', 4, 2),
(8, 'AEC1058', 'Química', 4, 2),
(9, 'ACF0904', 'Cálculo Vectorial', 5, 3),
(10, 'AED1026', 'Estructura de Datos', 5, 3),
(11, 'SCC1013', 'Investigación de Operaciones', 4, 3),
(12, 'SCF1006', 'Física General', 5, 3),
(13, 'ACF0905', 'Ecuaciones Diferenciales', 5, 4),
(14, 'SCC1017', 'Métodos Numéricos', 4, 4),
(15, 'SCD1027', 'Tópicos Avanzados de Programación', 5, 4),
(16, 'AEF1031', 'Fundamentos de Bases de Datos', 5, 4),
(17, 'AEC1034', 'Fundamentos de Telecomunicaciones', 4, 5),
(18, 'SCA1025', 'Taller de Bases de Datos', 4, 5),
(19, 'SCD1021', 'Redes de Computadoras', 5, 6),
(20, 'SCB1001', 'Administración de Bases de Datos', 5, 6),
(21, 'SCD1004', 'Conmutación y Enrutamiento en Redes de Datos', 5, 7),
(22, 'AEF1052', 'Probabilidad y Estadistica', 5, 3),
(23, 'AEC1061', 'Sistemas Operativos', 4, 5),
(24, 'SCA1026', 'Taller de Sistemas Operativos', 4, 6),
(25, 'SCC1023', 'Sistemas Programables', 4, 7),
(26, 'DAB2201', 'Desarrollo de aplicaciones Web', 5, 8),
(27, 'DAD2203', 'Metodos Emergentes', 5, 8),
(28, 'DAB2202', 'Desarrollo de aplicaciones moviles nativas', 5, 8),
(29, 'DAB2204', 'Desarrollo de aplicaciones moviles hibridas', 5, 9);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `materias_servicios`
--

CREATE TABLE `materias_servicios` (
  `id_materia` int(11) NOT NULL,
  `id_servicio` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `materias_servicios`
--

INSERT INTO `materias_servicios` (`id_materia`, `id_servicio`) VALUES
(1, 1),
(5, 1),
(16, 2),
(18, 2);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `mensajes`
--

CREATE TABLE `mensajes` (
  `id_mensaje` int(11) NOT NULL,
  `id_remitente` int(11) NOT NULL,
  `id_destinatario` int(11) NOT NULL,
  `id_cita` int(11) DEFAULT NULL,
  `contenido` text NOT NULL,
  `leido` tinyint(1) NOT NULL DEFAULT 0,
  `fecha_envio` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `mensajes_curso`
--

CREATE TABLE `mensajes_curso` (
  `id_mensaje` int(11) NOT NULL,
  `id_curso` int(11) NOT NULL,
  `id_autor` int(11) NOT NULL,
  `contenido` varchar(2000) NOT NULL,
  `fecha_envio` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `mensajes_curso`
--

INSERT INTO `mensajes_curso` (`id_mensaje`, `id_curso`, `id_autor`, `contenido`, `fecha_envio`) VALUES
(1, 1, 1, 'Bienvenidos. Traigan la lista de límites de la unidad 1.', '2026-12-10 13:31:44'),
(2, 3, 5, '¡Hola a todos! Recuerden que hoy veremos las medidas de tendencia central. Cualquier duda que tengan pueden escribirla por aquí.', '2026-12-10 13:39:34'),
(3, 3, 6, 'Profesor, ¿la mediana siempre es un valor que está en el conjunto de datos?', '2026-12-10 13:39:34'),
(4, 3, 5, 'No siempre. Cuando el número de datos es par, la mediana es el promedio de los dos valores centrales, por lo que puede no estar en el conjunto.', '2026-12-10 13:39:34'),
(5, 3, 7, '¡Gracias! Ya me quedó más claro.', '2026-12-10 13:39:34'),
(6, 3, 6, 'Hola profesor, podria volver a generar la evaluacion, aparece que no cargo', '2026-12-10 16:49:48');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `notas_leccion`
--

CREATE TABLE `notas_leccion` (
  `id_usuario` int(11) NOT NULL,
  `id_leccion` int(11) NOT NULL,
  `texto` varchar(2000) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `preguntas`
--

CREATE TABLE `preguntas` (
  `id_pregunta` int(11) NOT NULL,
  `id_leccion` int(11) NOT NULL,
  `enunciado` varchar(300) NOT NULL,
  `opcion_a` varchar(200) NOT NULL,
  `opcion_b` varchar(200) NOT NULL,
  `opcion_c` varchar(200) NOT NULL,
  `correcta` char(1) NOT NULL
) ;

--
-- Volcado de datos para la tabla `preguntas`
--

INSERT INTO `preguntas` (`id_pregunta`, `id_leccion`, `enunciado`, `opcion_a`, `opcion_b`, `opcion_c`, `correcta`) VALUES
(1, 1, '¿Qué es una muestra?', 'El conjunto completo', 'Un subconjunto observado', 'El promedio', 'b'),
(2, 2, 'Si hay un número par de datos, la mediana…', 'Siempre está en el conjunto', 'Puede ser el promedio de los dos centrales', 'Es el dato que más se repite', 'b'),
(3, 2, 'La moda es…', 'El dato más repetido', 'El promedio', 'El dato central', 'a'),
(4, 3, 'El rango se obtiene…', 'Restando el mínimo al máximo', 'Sumando todos los datos', 'Contando la moda', 'a'),
(5, 4, 'Un histograma sirve para…', 'Guardar contraseñas', 'Ver frecuencias por intervalo', 'Ordenar apellidos', 'b'),
(6, 5, 'Al cancelar (x−2) en ese límite, el resultado es…', '0', '4', '2', 'b'),
(7, 6, 'La derivada de x² es…', 'x', '2x', 'x²', 'b'),
(8, 7, 'La regla del producto se usa cuando…', 'Hay una suma', 'Hay una multiplicación de funciones', 'La función es constante', 'b'),
(9, 8, 'En una lista simple, cada nodo apunta…', 'A todos los demás', 'Solo al siguiente', 'Al anterior y al siguiente', 'b'),
(10, 9, 'Una pila sigue el orden…', 'FIFO', 'LIFO', 'Aleatorio', 'b'),
(11, 10, 'En un árbol, la raíz es…', 'Un nodo sin padre', 'Siempre una hoja', 'El último nodo', 'a'),
(12, 11, 'Si las rectas se cruzan en un punto, el sistema tiene…', 'Ninguna solución', 'Una solución', 'Infinitas', 'b'),
(13, 12, 'Se pueden multiplicar A y B si…', 'Tienen el mismo orden siempre', 'Las columnas de A igualan las filas de B', 'Son cuadradas únicamente', 'b'),
(14, 13, 'La magnitud de (3, 4) es…', '7', '5', '12', 'b'),
(15, 14, 'Un objeto es…', 'El archivo del programa', 'Una instancia de una clase', 'Un comentario', 'b'),
(16, 15, 'Encapsular sirve para…', 'Borrar la clase', 'Controlar cómo cambia el estado', 'Evitar todos los métodos', 'b'),
(17, 16, 'La herencia permite…', 'Copiar la contraseña', 'Reutilizar y especializar una clase', 'Borrar atributos', 'b'),
(18, 17, 'La llave primaria…', 'Puede repetirse', 'Identifica cada fila', 'Siempre es el nombre', 'b'),
(19, 18, 'WHERE sirve para…', 'Crear la base', 'Filtrar filas', 'Borrar la tabla', 'b'),
(20, 19, 'Una llave foránea…', 'Apunta a la llave de otra tabla', 'Reemplaza la primaria', 'No puede repetirse nunca', 'a');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `preguntas_eval`
--

CREATE TABLE `preguntas_eval` (
  `id_pregunta` int(11) NOT NULL,
  `id_evaluacion` int(11) NOT NULL,
  `enunciado` varchar(300) NOT NULL,
  `opcion_a` varchar(200) NOT NULL,
  `opcion_b` varchar(200) NOT NULL,
  `opcion_c` varchar(200) NOT NULL,
  `correcta` char(1) NOT NULL
) ;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `progreso_leccion`
--

CREATE TABLE `progreso_leccion` (
  `id_usuario` int(11) NOT NULL,
  `id_leccion` int(11) NOT NULL,
  `completada` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `progreso_leccion`
--

INSERT INTO `progreso_leccion` (`id_usuario`, `id_leccion`, `completada`) VALUES
(5, 1, 1);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `recursos`
--

CREATE TABLE `recursos` (
  `id_recurso` int(11) NOT NULL,
  `id_leccion` int(11) NOT NULL,
  `tipo` enum('video','pdf','ejercicio','cuestionario') NOT NULL,
  `titulo` varchar(150) NOT NULL,
  `detalle` varchar(2000) DEFAULT NULL,
  `extra` varchar(20) DEFAULT NULL,
  `archivo_guardado` varchar(80) DEFAULT NULL,
  `orden` int(11) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `recursos`
--

INSERT INTO `recursos` (`id_recurso`, `id_leccion`, `tipo`, `titulo`, `detalle`, `extra`, `archivo_guardado`, `orden`) VALUES
(4, 1, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 3),
(5, 2, 'video', 'Video: Medidas de tendencia central', 'Media, mediana y moda con datos pares e impares.', '12:34', NULL, 1),
(6, 2, 'pdf', 'Apuntes de la lección (PDF)', 'La media suma todos los datos y divide entre n. La mediana parte el conjunto ordenado a la mitad.', NULL, NULL, 2),
(8, 2, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(9, 3, 'video', 'Video: Medidas de dispersión', 'Rango, varianza y desviación estándar.', '11:05', NULL, 1),
(10, 3, 'pdf', 'Apuntes de la lección (PDF)', 'El rango es máximo menos mínimo. La desviación estándar mide qué tan alejados están los datos de la media.', NULL, NULL, 2),
(11, 3, 'ejercicio', 'Ejercicios de práctica', 'Calcula el rango de 3, 9, 5, 12.', NULL, NULL, 3),
(12, 3, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(13, 4, 'video', 'Video: Gráficas y distribución', 'Histograma y la forma de campana.', '10:40', NULL, 1),
(14, 4, 'pdf', 'Apuntes de la lección (PDF)', 'Un histograma agrupa los datos en intervalos. La campana simétrica concentra la mayoría cerca de la media.', NULL, NULL, 2),
(15, 4, 'ejercicio', 'Ejercicios de práctica', 'Dibuja un histograma con intervalos de 5 para una lista de 12 edades.', NULL, NULL, 3),
(16, 4, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(17, 5, 'video', 'Video: Límites', 'Qué es acercarse a un valor.', '10:00', NULL, 1),
(18, 5, 'pdf', 'Apuntes de la lección (PDF)', 'El límite describe hacia dónde va la función, no siempre el valor en el punto.', NULL, NULL, 2),
(19, 5, 'ejercicio', 'Ejercicios de práctica', 'Calcula lim x→2 (x² − 4) / (x − 2).', NULL, NULL, 3),
(20, 5, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(21, 6, 'video', 'Video: La derivada', 'Pendiente de la recta tangente.', '13:10', NULL, 1),
(22, 6, 'pdf', 'Apuntes de la lección (PDF)', 'La derivada es el límite del cociente incremental.', NULL, NULL, 2),
(23, 6, 'ejercicio', 'Ejercicios de práctica', 'Deriva f(x) = x² con la definición.', NULL, NULL, 3),
(24, 6, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(25, 7, 'video', 'Video: Reglas de derivación', 'Suma, producto y cadena.', '12:00', NULL, 1),
(26, 7, 'pdf', 'Apuntes de la lección (PDF)', 'No hace falta la definición en cada ejercicio: usa las reglas.', NULL, NULL, 2),
(27, 7, 'ejercicio', 'Ejercicios de práctica', 'Deriva (3x² + 1)⁵.', NULL, NULL, 3),
(28, 7, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(29, 8, 'video', 'Video: Listas', 'Nodos, enlace al siguiente y recorrido.', '09:40', NULL, 1),
(30, 8, 'pdf', 'Apuntes de la lección (PDF)', 'Cada nodo guarda un dato y la dirección del siguiente.', NULL, NULL, 2),
(31, 8, 'ejercicio', 'Ejercicios de práctica', 'Dibuja la lista 4 → 8 → 1 y elimina el 8.', NULL, NULL, 3),
(32, 8, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(33, 9, 'video', 'Video: Pilas y colas', 'LIFO y FIFO.', '08:50', NULL, 1),
(34, 9, 'pdf', 'Apuntes de la lección (PDF)', 'La pila saca el último que entró. La cola saca el primero.', NULL, NULL, 2),
(35, 9, 'ejercicio', 'Ejercicios de práctica', 'Simula una cola con las llegadas A, B, C.', NULL, NULL, 3),
(36, 9, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(37, 10, 'video', 'Video: Árboles', 'Raíz, hijos y recorridos.', '14:15', NULL, 1),
(38, 10, 'pdf', 'Apuntes de la lección (PDF)', 'Inorden visita izquierdo, raíz, derecho.', NULL, NULL, 2),
(39, 10, 'ejercicio', 'Ejercicios de práctica', 'Dibuja un árbol binario de búsqueda con 7, 3, 9.', NULL, NULL, 3),
(40, 10, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(41, 11, 'video', 'Video: Sistemas de ecuaciones', 'Dos ecuaciones, una solución.', '09:10', NULL, 1),
(42, 11, 'pdf', 'Apuntes de la lección (PDF)', 'Cada ecuación es una recta. La solución es donde se cruzan.', NULL, NULL, 2),
(43, 11, 'ejercicio', 'Ejercicios de práctica', 'Resuelve x + y = 5, x − y = 1.', NULL, NULL, 3),
(44, 11, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(45, 12, 'video', 'Video: Matrices', 'Suma y multiplicación.', '11:30', NULL, 1),
(46, 12, 'pdf', 'Apuntes de la lección (PDF)', 'Para multiplicar, las columnas de A deben coincidir con las filas de B.', NULL, NULL, 2),
(47, 12, 'ejercicio', 'Ejercicios de práctica', 'Multiplica una matriz 2×2 por el vector (1, 0).', NULL, NULL, 3),
(48, 12, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(49, 13, 'video', 'Video: Vectores', 'Magnitud y dirección.', '08:20', NULL, 1),
(50, 13, 'pdf', 'Apuntes de la lección (PDF)', 'Sumar vectores es sumar componentes.', NULL, NULL, 2),
(51, 13, 'ejercicio', 'Ejercicios de práctica', 'Calcula la magnitud de (3, 4).', NULL, NULL, 3),
(52, 13, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(53, 14, 'video', 'Video: Clases y objetos', 'El molde y las instancias.', '10:25', NULL, 1),
(54, 14, 'pdf', 'Apuntes de la lección (PDF)', 'La clase describe los atributos. El objeto es un caso concreto.', NULL, NULL, 2),
(55, 14, 'ejercicio', 'Ejercicios de práctica', 'Modela una clase Alumno con nombre y matrícula.', NULL, NULL, 3),
(56, 14, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(57, 15, 'video', 'Video: Encapsulación', 'Ocultar el estado.', '09:00', NULL, 1),
(58, 15, 'pdf', 'Apuntes de la lección (PDF)', 'El estado interno se cambia con métodos, no directamente.', NULL, NULL, 2),
(59, 15, 'ejercicio', 'Ejercicios de práctica', 'Protege el saldo de una clase Cuenta.', NULL, NULL, 3),
(60, 15, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(61, 16, 'video', 'Video: Herencia', 'Reutilizar y especializar.', '12:45', NULL, 1),
(62, 16, 'pdf', 'Apuntes de la lección (PDF)', 'La clase hija parte de la base y puede cambiar un método.', NULL, NULL, 2),
(63, 16, 'ejercicio', 'Ejercicios de práctica', 'Crea Figura y luego Círculo que calcule su área.', NULL, NULL, 3),
(64, 16, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(65, 17, 'video', 'Video: Tablas y llaves', 'Filas, columnas y la llave primaria.', '08:40', NULL, 1),
(66, 17, 'pdf', 'Apuntes de la lección (PDF)', 'La llave primaria no se repite y no queda vacía.', NULL, NULL, 2),
(67, 17, 'ejercicio', 'Ejercicios de práctica', 'Elige la llave de una tabla de alumnos.', NULL, NULL, 3),
(68, 17, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(69, 18, 'video', 'Video: Consultas SQL', 'Filtrar con SELECT y WHERE.', '13:00', NULL, 1),
(70, 18, 'pdf', 'Apuntes de la lección (PDF)', 'WHERE se queda con las filas que cumplen la condición.', NULL, NULL, 2),
(71, 18, 'ejercicio', 'Ejercicios de práctica', 'Escribe la consulta de alumnos con promedio mayor a 8.', NULL, NULL, 3),
(72, 18, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(73, 19, 'video', 'Video: Relaciones', 'Uno a muchos con llave foránea.', '10:10', NULL, 1),
(74, 19, 'pdf', 'Apuntes de la lección (PDF)', 'La llave foránea apunta a la primaria de otra tabla.', NULL, NULL, 2),
(75, 19, 'ejercicio', 'Ejercicios de práctica', 'Relaciona Curso con Alumno inscrito.', NULL, NULL, 3),
(76, 19, 'cuestionario', 'Cuestionario de la lección', NULL, NULL, NULL, 4),
(80, 1, 'video', 'Conceptos Basicos de la estadistica', 'https://youtu.be/UjjzJ6KMTVE', NULL, NULL, 1),
(81, 1, 'pdf', 'Conceptos_basicos_de_estadistica', NULL, NULL, '1796938895934-8eb0705d2647.pdf', 1);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `servicios`
--

CREATE TABLE `servicios` (
  `id_servicio` int(11) NOT NULL,
  `id_categoria` int(11) NOT NULL,
  `id_tutor` int(11) NOT NULL,
  `nombre_servicio` varchar(150) NOT NULL,
  `descripcion` text DEFAULT NULL,
  `duracion_minutos` int(11) NOT NULL DEFAULT 45,
  `modalidad` enum('presencial','online') NOT NULL DEFAULT 'presencial',
  `estado` enum('activo','inactivo') NOT NULL DEFAULT 'activo'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `servicios`
--

INSERT INTO `servicios` (`id_servicio`, `id_categoria`, `id_tutor`, `nombre_servicio`, `descripcion`, `duracion_minutos`, `modalidad`, `estado`) VALUES
(1, 1, 1, 'Asesoría de Cálculo', 'Límites, derivadas e integrales', 45, 'presencial', 'activo'),
(2, 1, 2, 'Asesoría de Bases de Datos', 'Modelo relacional y SQL', 60, 'online', 'activo');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tutores_perfiles`
--

CREATE TABLE `tutores_perfiles` (
  `id_tutor_perfil` int(11) NOT NULL,
  `id_usuario` int(11) NOT NULL,
  `num_empleado_cedula` varchar(50) DEFAULT NULL,
  `especialidad` varchar(150) NOT NULL,
  `cubiculo_ubicacion` varchar(100) DEFAULT NULL,
  `departamento` varchar(100) DEFAULT NULL,
  `biografia` text DEFAULT NULL,
  `destacado` tinyint(1) NOT NULL DEFAULT 0,
  `estado_solicitud` enum('pendiente','aprobado','rechazado') NOT NULL DEFAULT 'pendiente',
  `fecha_solicitud` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `tutores_perfiles`
--

INSERT INTO `tutores_perfiles` (`id_tutor_perfil`, `id_usuario`, `num_empleado_cedula`, `especialidad`, `cubiculo_ubicacion`, `departamento`, `biografia`, `destacado`, `estado_solicitud`, `fecha_solicitud`) VALUES
(1, 1, NULL, 'Matemáticas', 'Edificio B, cubículo 4', 'Ciencias Básicas', 'Doce años enseñando cálculo y álgebra a estudiantes de ingeniería.', 1, 'aprobado', '2026-12-10 13:31:44'),
(2, 2, NULL, 'Programación', 'Edificio K, cubículo 2', 'Sistemas Computacionales', 'Asesor de estructuras de datos y bases de datos.', 0, 'aprobado', '2026-12-10 13:31:44'),
(3, 5, NULL, 'Estadística', 'Edificio C, salón 2', 'Ciencias Básicas', 'Profesor de estadística aplicada para ingeniería.', 1, 'aprobado', '2026-12-10 13:39:34'),
(4, 17, NULL, 'Programacion', 'Edificio Q 08', 'Ciencias Basicas', 'Me gustaria que mas alumnos aprendan programacion y vean que no es tan dificil', 0, 'pendiente', '2026-12-10 18:30:18');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios`
--

CREATE TABLE `usuarios` (
  `id_usuario` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `apellido` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `rol` enum('estudiante','tutor','admin') NOT NULL DEFAULT 'estudiante',
  `telefono` varchar(20) DEFAULT NULL,
  `foto_perfil` varchar(255) DEFAULT 'default.jpg',
  `estado` enum('activo','inactivo') NOT NULL DEFAULT 'activo',
  `fecha_registro` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `usuarios`
--

INSERT INTO `usuarios` (`id_usuario`, `nombre`, `apellido`, `email`, `password_hash`, `rol`, `telefono`, `foto_perfil`, `estado`, `fecha_registro`) VALUES
(1, 'Laura', 'Méndez', 'laura.tutor@demo.com', '$2a$10$WIupiEvpF1g.arzNgPZAnOkE9DX.jsu/gaWuZsUmrjQJnehBVvqQG', 'tutor', NULL, 'default.jpg', 'activo', '2026-12-10 13:31:44'),
(2, 'Carlos', 'Ruiz', 'carlos.tutor@demo.com', '$2a$10$WIupiEvpF1g.arzNgPZAnOkE9DX.jsu/gaWuZsUmrjQJnehBVvqQG', 'tutor', NULL, 'default.jpg', 'activo', '2026-12-10 13:31:44'),
(3, 'Ana', 'Torres', 'ana.estudiante@demo.com', '$2a$10$WIupiEvpF1g.arzNgPZAnOkE9DX.jsu/gaWuZsUmrjQJnehBVvqQG', 'estudiante', NULL, 'default.jpg', 'activo', '2026-12-10 13:31:44'),
(4, 'Administrador', 'Agenda Hub', 'admin@agendahub.com', '$2a$10$.0ntiuXPjDB5UFG8QvRVuuNaTQ9dp5Eobd6/k9mZHPesghXBUBc1q', 'admin', NULL, 'default.jpg', 'activo', '2026-12-10 13:39:22'),
(5, 'Carlos', 'Méndez', 'carlos.mendez@demo.com', '$2a$10$jIBII1H/PnR4lBPT.HqyveB.4KLGtJmKySAAU4sr1n3t24bprKNJa', 'tutor', NULL, 'default.jpg', 'activo', '2026-12-10 13:39:34'),
(6, 'Lucía', 'Martínez', 'lucia.martinez@demo.com', '$2a$10$UrpqcizwsIY7Bijj82MxUuAkk0CPgnkCm6Ouu36XvvmduZA3C6/yG', 'estudiante', NULL, 'default.jpg', 'activo', '2026-12-10 13:39:34'),
(7, 'José', 'Pérez', 'jose.perez@demo.com', '$2a$10$UrpqcizwsIY7Bijj82MxUuAkk0CPgnkCm6Ouu36XvvmduZA3C6/yG', 'estudiante', NULL, 'default.jpg', 'activo', '2026-12-10 13:39:34'),
(8, 'Luis', 'Gómez', 'luis.gomez@demo.com', '$2a$10$UrpqcizwsIY7Bijj82MxUuAkk0CPgnkCm6Ouu36XvvmduZA3C6/yG', 'estudiante', NULL, 'default.jpg', 'activo', '2026-12-10 13:39:34'),
(9, 'Pedro', 'Sánchez', 'pedro.sanchez@demo.com', '$2a$10$UrpqcizwsIY7Bijj82MxUuAkk0CPgnkCm6Ouu36XvvmduZA3C6/yG', 'estudiante', NULL, 'default.jpg', 'activo', '2026-12-10 13:39:34'),
(10, 'Elena', 'Cruz', 'elena.cruz@demo.com', '$2a$10$UrpqcizwsIY7Bijj82MxUuAkk0CPgnkCm6Ouu36XvvmduZA3C6/yG', 'estudiante', NULL, 'default.jpg', 'activo', '2026-12-10 13:39:34'),
(11, 'Sofía', 'Ramírez', 'sofia.ramirez@demo.com', '$2a$10$UrpqcizwsIY7Bijj82MxUuAkk0CPgnkCm6Ouu36XvvmduZA3C6/yG', 'estudiante', NULL, 'default.jpg', 'activo', '2026-12-10 13:39:34'),
(12, 'Hugo', 'Díaz', 'hugo.diaz@demo.com', '$2a$10$UrpqcizwsIY7Bijj82MxUuAkk0CPgnkCm6Ouu36XvvmduZA3C6/yG', 'estudiante', NULL, 'default.jpg', 'activo', '2026-12-10 13:39:34'),
(13, 'Diego', 'Navarro', 'diego.navarro@demo.com', '$2a$10$UrpqcizwsIY7Bijj82MxUuAkk0CPgnkCm6Ouu36XvvmduZA3C6/yG', 'estudiante', NULL, 'default.jpg', 'activo', '2026-12-10 13:39:34'),
(14, 'Valeria', 'Ortiz', 'valeria.ortiz@demo.com', '$2a$10$UrpqcizwsIY7Bijj82MxUuAkk0CPgnkCm6Ouu36XvvmduZA3C6/yG', 'estudiante', NULL, 'default.jpg', 'activo', '2026-12-10 13:39:34'),
(15, 'María', 'López', 'maria.lopez@demo.com', '$2a$10$UrpqcizwsIY7Bijj82MxUuAkk0CPgnkCm6Ouu36XvvmduZA3C6/yG', 'estudiante', NULL, 'default.jpg', 'activo', '2026-12-10 13:39:34'),
(16, 'Andrés', 'Gil', 'andres.gil@demo.com', '$2a$10$UrpqcizwsIY7Bijj82MxUuAkk0CPgnkCm6Ouu36XvvmduZA3C6/yG', 'estudiante', NULL, 'default.jpg', 'activo', '2026-12-10 13:39:34'),
(17, 'Nathan Fernando', 'Fernandez Arevalo', 'nathan@ejemplo.com', '$2a$10$5SylUGYVDChuIqZ8/SdbVukQne3mXZ7x8zScLIft/Aby218Z3YdLi', 'estudiante', NULL, 'default.jpg', 'activo', '2026-12-10 18:30:18');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `valoraciones`
--

CREATE TABLE `valoraciones` (
  `id_valoracion` int(11) NOT NULL,
  `id_cita` int(11) NOT NULL,
  `id_estudiante` int(11) NOT NULL,
  `id_tutor` int(11) NOT NULL,
  `calificacion` tinyint(4) NOT NULL CHECK (`calificacion` between 1 and 5),
  `comentario` text DEFAULT NULL,
  `fecha_creacion` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `actividades`
--
ALTER TABLE `actividades`
  ADD PRIMARY KEY (`id_actividad`),
  ADD KEY `id_curso` (`id_curso`),
  ADD KEY `id_leccion` (`id_leccion`);

--
-- Indices de la tabla `calificaciones`
--
ALTER TABLE `calificaciones`
  ADD PRIMARY KEY (`id_calificacion`),
  ADD UNIQUE KEY `uk_usuario_leccion` (`id_usuario`,`id_leccion`),
  ADD KEY `id_leccion` (`id_leccion`);

--
-- Indices de la tabla `categorias_servicio`
--
ALTER TABLE `categorias_servicio`
  ADD PRIMARY KEY (`id_categoria`),
  ADD UNIQUE KEY `nombre` (`nombre`);

--
-- Indices de la tabla `citas`
--
ALTER TABLE `citas`
  ADD PRIMARY KEY (`id_cita`),
  ADD KEY `id_servicio` (`id_servicio`),
  ADD KEY `idx_tutor_fecha_hora` (`id_tutor`,`fecha_cita`,`hora_inicio`),
  ADD KEY `idx_estudiante_citas` (`id_estudiante`,`estado`);

--
-- Indices de la tabla `cursos`
--
ALTER TABLE `cursos`
  ADD PRIMARY KEY (`id_curso`),
  ADD KEY `id_tutor` (`id_tutor`),
  ADD KEY `id_materia` (`id_materia`),
  ADD KEY `idx_curso_catalogo` (`estado`,`id_tutor`);

--
-- Indices de la tabla `entregas`
--
ALTER TABLE `entregas`
  ADD PRIMARY KEY (`id_entrega`),
  ADD UNIQUE KEY `uk_actividad_alumno` (`id_actividad`,`id_estudiante`),
  ADD KEY `id_estudiante` (`id_estudiante`);

--
-- Indices de la tabla `evaluaciones`
--
ALTER TABLE `evaluaciones`
  ADD PRIMARY KEY (`id_evaluacion`),
  ADD KEY `id_curso` (`id_curso`),
  ADD KEY `id_leccion` (`id_leccion`);

--
-- Indices de la tabla `foro`
--
ALTER TABLE `foro`
  ADD PRIMARY KEY (`id_foro`),
  ADD KEY `id_curso` (`id_curso`),
  ADD KEY `id_autor` (`id_autor`);

--
-- Indices de la tabla `horarios_disponibilidad`
--
ALTER TABLE `horarios_disponibilidad`
  ADD PRIMARY KEY (`id_horario`),
  ADD KEY `idx_tutor_dia` (`id_tutor`,`dia_semana`),
  ADD KEY `idx_tutor_fecha` (`id_tutor`,`fecha_especifica`);

--
-- Indices de la tabla `inscripciones`
--
ALTER TABLE `inscripciones`
  ADD PRIMARY KEY (`id_inscripcion`),
  ADD UNIQUE KEY `uk_curso_estudiante` (`id_curso`,`id_estudiante`),
  ADD KEY `id_estudiante` (`id_estudiante`);

--
-- Indices de la tabla `intentos_eval`
--
ALTER TABLE `intentos_eval`
  ADD PRIMARY KEY (`id_intento`),
  ADD UNIQUE KEY `uk_eval_usuario` (`id_evaluacion`,`id_usuario`),
  ADD KEY `id_usuario` (`id_usuario`);

--
-- Indices de la tabla `lecciones`
--
ALTER TABLE `lecciones`
  ADD PRIMARY KEY (`id_leccion`),
  ADD UNIQUE KEY `uk_curso_numero` (`id_curso`,`numero`);

--
-- Indices de la tabla `materias`
--
ALTER TABLE `materias`
  ADD PRIMARY KEY (`id_materia`),
  ADD UNIQUE KEY `clave` (`clave`);

--
-- Indices de la tabla `materias_servicios`
--
ALTER TABLE `materias_servicios`
  ADD PRIMARY KEY (`id_materia`,`id_servicio`),
  ADD KEY `id_servicio` (`id_servicio`);

--
-- Indices de la tabla `mensajes`
--
ALTER TABLE `mensajes`
  ADD PRIMARY KEY (`id_mensaje`),
  ADD KEY `id_remitente` (`id_remitente`),
  ADD KEY `id_destinatario` (`id_destinatario`),
  ADD KEY `id_cita` (`id_cita`);

--
-- Indices de la tabla `mensajes_curso`
--
ALTER TABLE `mensajes_curso`
  ADD PRIMARY KEY (`id_mensaje`),
  ADD KEY `id_autor` (`id_autor`),
  ADD KEY `idx_chat_curso` (`id_curso`,`id_mensaje`);

--
-- Indices de la tabla `notas_leccion`
--
ALTER TABLE `notas_leccion`
  ADD PRIMARY KEY (`id_usuario`,`id_leccion`),
  ADD KEY `id_leccion` (`id_leccion`);

--
-- Indices de la tabla `preguntas`
--
ALTER TABLE `preguntas`
  ADD PRIMARY KEY (`id_pregunta`),
  ADD KEY `id_leccion` (`id_leccion`);

--
-- Indices de la tabla `preguntas_eval`
--
ALTER TABLE `preguntas_eval`
  ADD PRIMARY KEY (`id_pregunta`),
  ADD KEY `id_evaluacion` (`id_evaluacion`);

--
-- Indices de la tabla `progreso_leccion`
--
ALTER TABLE `progreso_leccion`
  ADD PRIMARY KEY (`id_usuario`,`id_leccion`),
  ADD KEY `id_leccion` (`id_leccion`);

--
-- Indices de la tabla `recursos`
--
ALTER TABLE `recursos`
  ADD PRIMARY KEY (`id_recurso`),
  ADD KEY `id_leccion` (`id_leccion`);

--
-- Indices de la tabla `servicios`
--
ALTER TABLE `servicios`
  ADD PRIMARY KEY (`id_servicio`),
  ADD KEY `id_categoria` (`id_categoria`),
  ADD KEY `idx_tutor_servicio` (`id_tutor`,`estado`);

--
-- Indices de la tabla `tutores_perfiles`
--
ALTER TABLE `tutores_perfiles`
  ADD PRIMARY KEY (`id_tutor_perfil`),
  ADD UNIQUE KEY `id_usuario` (`id_usuario`);

--
-- Indices de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`id_usuario`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_email` (`email`),
  ADD KEY `idx_rol` (`rol`);

--
-- Indices de la tabla `valoraciones`
--
ALTER TABLE `valoraciones`
  ADD PRIMARY KEY (`id_valoracion`),
  ADD UNIQUE KEY `id_cita` (`id_cita`),
  ADD KEY `id_estudiante` (`id_estudiante`),
  ADD KEY `id_tutor` (`id_tutor`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `actividades`
--
ALTER TABLE `actividades`
  MODIFY `id_actividad` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `calificaciones`
--
ALTER TABLE `calificaciones`
  MODIFY `id_calificacion` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT de la tabla `categorias_servicio`
--
ALTER TABLE `categorias_servicio`
  MODIFY `id_categoria` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `citas`
--
ALTER TABLE `citas`
  MODIFY `id_cita` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `cursos`
--
ALTER TABLE `cursos`
  MODIFY `id_curso` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `entregas`
--
ALTER TABLE `entregas`
  MODIFY `id_entrega` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `evaluaciones`
--
ALTER TABLE `evaluaciones`
  MODIFY `id_evaluacion` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `foro`
--
ALTER TABLE `foro`
  MODIFY `id_foro` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `horarios_disponibilidad`
--
ALTER TABLE `horarios_disponibilidad`
  MODIFY `id_horario` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT de la tabla `inscripciones`
--
ALTER TABLE `inscripciones`
  MODIFY `id_inscripcion` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT de la tabla `intentos_eval`
--
ALTER TABLE `intentos_eval`
  MODIFY `id_intento` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `lecciones`
--
ALTER TABLE `lecciones`
  MODIFY `id_leccion` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=21;

--
-- AUTO_INCREMENT de la tabla `materias`
--
ALTER TABLE `materias`
  MODIFY `id_materia` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=32;

--
-- AUTO_INCREMENT de la tabla `mensajes`
--
ALTER TABLE `mensajes`
  MODIFY `id_mensaje` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `mensajes_curso`
--
ALTER TABLE `mensajes_curso`
  MODIFY `id_mensaje` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT de la tabla `preguntas`
--
ALTER TABLE `preguntas`
  MODIFY `id_pregunta` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `preguntas_eval`
--
ALTER TABLE `preguntas_eval`
  MODIFY `id_pregunta` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `recursos`
--
ALTER TABLE `recursos`
  MODIFY `id_recurso` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=82;

--
-- AUTO_INCREMENT de la tabla `servicios`
--
ALTER TABLE `servicios`
  MODIFY `id_servicio` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT de la tabla `tutores_perfiles`
--
ALTER TABLE `tutores_perfiles`
  MODIFY `id_tutor_perfil` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `id_usuario` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- AUTO_INCREMENT de la tabla `valoraciones`
--
ALTER TABLE `valoraciones`
  MODIFY `id_valoracion` int(11) NOT NULL AUTO_INCREMENT;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `actividades`
--
ALTER TABLE `actividades`
  ADD CONSTRAINT `actividades_ibfk_1` FOREIGN KEY (`id_curso`) REFERENCES `cursos` (`id_curso`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `actividades_ibfk_2` FOREIGN KEY (`id_leccion`) REFERENCES `lecciones` (`id_leccion`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Filtros para la tabla `calificaciones`
--
ALTER TABLE `calificaciones`
  ADD CONSTRAINT `calificaciones_ibfk_1` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `calificaciones_ibfk_2` FOREIGN KEY (`id_leccion`) REFERENCES `lecciones` (`id_leccion`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `citas`
--
ALTER TABLE `citas`
  ADD CONSTRAINT `citas_ibfk_1` FOREIGN KEY (`id_estudiante`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `citas_ibfk_2` FOREIGN KEY (`id_tutor`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `citas_ibfk_3` FOREIGN KEY (`id_servicio`) REFERENCES `servicios` (`id_servicio`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `cursos`
--
ALTER TABLE `cursos`
  ADD CONSTRAINT `cursos_ibfk_1` FOREIGN KEY (`id_tutor`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `cursos_ibfk_2` FOREIGN KEY (`id_materia`) REFERENCES `materias` (`id_materia`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Filtros para la tabla `entregas`
--
ALTER TABLE `entregas`
  ADD CONSTRAINT `entregas_ibfk_1` FOREIGN KEY (`id_actividad`) REFERENCES `actividades` (`id_actividad`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `entregas_ibfk_2` FOREIGN KEY (`id_estudiante`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `evaluaciones`
--
ALTER TABLE `evaluaciones`
  ADD CONSTRAINT `evaluaciones_ibfk_1` FOREIGN KEY (`id_curso`) REFERENCES `cursos` (`id_curso`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `evaluaciones_ibfk_2` FOREIGN KEY (`id_leccion`) REFERENCES `lecciones` (`id_leccion`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Filtros para la tabla `foro`
--
ALTER TABLE `foro`
  ADD CONSTRAINT `foro_ibfk_1` FOREIGN KEY (`id_curso`) REFERENCES `cursos` (`id_curso`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `foro_ibfk_2` FOREIGN KEY (`id_autor`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `horarios_disponibilidad`
--
ALTER TABLE `horarios_disponibilidad`
  ADD CONSTRAINT `horarios_disponibilidad_ibfk_1` FOREIGN KEY (`id_tutor`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `inscripciones`
--
ALTER TABLE `inscripciones`
  ADD CONSTRAINT `inscripciones_ibfk_1` FOREIGN KEY (`id_curso`) REFERENCES `cursos` (`id_curso`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `inscripciones_ibfk_2` FOREIGN KEY (`id_estudiante`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `intentos_eval`
--
ALTER TABLE `intentos_eval`
  ADD CONSTRAINT `intentos_eval_ibfk_1` FOREIGN KEY (`id_evaluacion`) REFERENCES `evaluaciones` (`id_evaluacion`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `intentos_eval_ibfk_2` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `lecciones`
--
ALTER TABLE `lecciones`
  ADD CONSTRAINT `lecciones_ibfk_1` FOREIGN KEY (`id_curso`) REFERENCES `cursos` (`id_curso`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `materias_servicios`
--
ALTER TABLE `materias_servicios`
  ADD CONSTRAINT `materias_servicios_ibfk_1` FOREIGN KEY (`id_materia`) REFERENCES `materias` (`id_materia`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `materias_servicios_ibfk_2` FOREIGN KEY (`id_servicio`) REFERENCES `servicios` (`id_servicio`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `mensajes`
--
ALTER TABLE `mensajes`
  ADD CONSTRAINT `mensajes_ibfk_1` FOREIGN KEY (`id_remitente`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `mensajes_ibfk_2` FOREIGN KEY (`id_destinatario`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `mensajes_ibfk_3` FOREIGN KEY (`id_cita`) REFERENCES `citas` (`id_cita`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Filtros para la tabla `mensajes_curso`
--
ALTER TABLE `mensajes_curso`
  ADD CONSTRAINT `mensajes_curso_ibfk_1` FOREIGN KEY (`id_curso`) REFERENCES `cursos` (`id_curso`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `mensajes_curso_ibfk_2` FOREIGN KEY (`id_autor`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `notas_leccion`
--
ALTER TABLE `notas_leccion`
  ADD CONSTRAINT `notas_leccion_ibfk_1` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `notas_leccion_ibfk_2` FOREIGN KEY (`id_leccion`) REFERENCES `lecciones` (`id_leccion`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `preguntas`
--
ALTER TABLE `preguntas`
  ADD CONSTRAINT `preguntas_ibfk_1` FOREIGN KEY (`id_leccion`) REFERENCES `lecciones` (`id_leccion`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `preguntas_eval`
--
ALTER TABLE `preguntas_eval`
  ADD CONSTRAINT `preguntas_eval_ibfk_1` FOREIGN KEY (`id_evaluacion`) REFERENCES `evaluaciones` (`id_evaluacion`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `progreso_leccion`
--
ALTER TABLE `progreso_leccion`
  ADD CONSTRAINT `progreso_leccion_ibfk_1` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `progreso_leccion_ibfk_2` FOREIGN KEY (`id_leccion`) REFERENCES `lecciones` (`id_leccion`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `recursos`
--
ALTER TABLE `recursos`
  ADD CONSTRAINT `recursos_ibfk_1` FOREIGN KEY (`id_leccion`) REFERENCES `lecciones` (`id_leccion`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `servicios`
--
ALTER TABLE `servicios`
  ADD CONSTRAINT `servicios_ibfk_1` FOREIGN KEY (`id_categoria`) REFERENCES `categorias_servicio` (`id_categoria`) ON UPDATE CASCADE,
  ADD CONSTRAINT `servicios_ibfk_2` FOREIGN KEY (`id_tutor`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `tutores_perfiles`
--
ALTER TABLE `tutores_perfiles`
  ADD CONSTRAINT `tutores_perfiles_ibfk_1` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `valoraciones`
--
ALTER TABLE `valoraciones`
  ADD CONSTRAINT `valoraciones_ibfk_1` FOREIGN KEY (`id_cita`) REFERENCES `citas` (`id_cita`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `valoraciones_ibfk_2` FOREIGN KEY (`id_estudiante`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `valoraciones_ibfk_3` FOREIGN KEY (`id_tutor`) REFERENCES `usuarios` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
