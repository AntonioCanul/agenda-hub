// Crea las clases de cada curso y las cuentas de maestro y alumno.
// Uso: node database/sembrar-aula.js
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const fs = require("fs");
const bcrypt = require("bcryptjs");
const mysql = require("mysql2/promise");

const HASH_ALUMNO = bcrypt.hashSync("Alumno123", 10);
const HASH_MAESTRO = bcrypt.hashSync("Maestro123", 10);

function clase(titulo, resumen, formula, puntos, duracion, pdf, ejercicio, preguntas) {
  return {
    titulo, resumen, formula, puntos, duracion,
    recursos: [
      { tipo: "video", titulo: `Video: ${titulo}`, extra: duracion, detalle: resumen },
      { tipo: "pdf", titulo: "Apuntes de la lección (PDF)", extra: null, detalle: pdf },
      { tipo: "ejercicio", titulo: "Ejercicios de práctica", extra: null, detalle: ejercicio },
      { tipo: "cuestionario", titulo: "Cuestionario de la lección", extra: null, detalle: null }
    ],
    preguntas
  };
}

const CURSOS = [
  {
    titulo: "Matemáticas: introducción a la estadística",
    descripcion: "De los datos crudos a la media, la mediana y la moda, con práctica en cada clase.",
    modalidad: "online",
    cupo: 30,
    materia: "AEF1052",
    tutor: {
      nuevo: true,
      nombre: "Carlos",
      apellido: "Méndez",
      email: "carlos.mendez@demo.com",
      hash: HASH_MAESTRO,
      especialidad: "Estadística",
      departamento: "Ciencias Básicas",
      ubicacion: "Edificio C, salón 2",
      bio: "Profesor de estadística aplicada para ingeniería.",
      destacado: 1
    },
    alumnos: [
      ["Lucía", "Martínez", "lucia.martinez@demo.com"],
      ["José", "Pérez", "jose.perez@demo.com"]
    ],
    mensajes: [
      ["tutor", "¡Hola a todos! Recuerden que hoy veremos las medidas de tendencia central. Cualquier duda que tengan pueden escribirla por aquí."],
      ["lucia.martinez@demo.com", "Profesor, ¿la mediana siempre es un valor que está en el conjunto de datos?"],
      ["tutor", "No siempre. Cuando el número de datos es par, la mediana es el promedio de los dos valores centrales, por lo que puede no estar en el conjunto."],
      ["jose.perez@demo.com", "¡Gracias! Ya me quedó más claro."]
    ],
    foro: ["Duda de la tarea 1", "¿El ejercicio 3 se entrega antes del viernes?"],
    lecciones: [
      clase(
        "Conceptos básicos",
        "Población, muestra y tipos de variable.",
        "n = tamaño de la muestra",
        "Población|Muestra|Variable",
        "09:20",
        "Una población es el conjunto completo. La muestra es el subconjunto que sí observamos.",
        "Clasifica 5 variables del salón en cualitativas o cuantitativas.",
        [["¿Qué es una muestra?", "El conjunto completo", "Un subconjunto observado", "El promedio", "b"]]
      ),
      clase(
        "Medidas de tendencia central",
        "Media, mediana y moda con datos pares e impares.",
        "x̄ = Σ xᵢ / n",
        "Media|Mediana|Moda",
        "12:34",
        "La media suma todos los datos y divide entre n. La mediana parte el conjunto ordenado a la mitad.",
        "Calcula media, mediana y moda de: 4, 8, 6, 8, 10.",
        [
          ["Si hay un número par de datos, la mediana…", "Siempre está en el conjunto", "Puede ser el promedio de los dos centrales", "Es el dato que más se repite", "b"],
          ["La moda es…", "El dato más repetido", "El promedio", "El dato central", "a"]
        ]
      ),
      clase(
        "Medidas de dispersión",
        "Rango, varianza y desviación estándar.",
        "s = √[ Σ(xᵢ − x̄)² / (n − 1) ]",
        "Rango|Varianza|Desviación",
        "11:05",
        "El rango es máximo menos mínimo. La desviación estándar mide qué tan alejados están los datos de la media.",
        "Calcula el rango de 3, 9, 5, 12.",
        [["El rango se obtiene…", "Restando el mínimo al máximo", "Sumando todos los datos", "Contando la moda", "a"]]
      ),
      clase(
        "Gráficas y distribución",
        "Histograma y la forma de campana.",
        "f = frecuencia",
        "Histograma|Simetría|Sesgo",
        "10:40",
        "Un histograma agrupa los datos en intervalos. La campana simétrica concentra la mayoría cerca de la media.",
        "Dibuja un histograma con intervalos de 5 para una lista de 12 edades.",
        [["Un histograma sirve para…", "Guardar contraseñas", "Ver frecuencias por intervalo", "Ordenar apellidos", "b"]]
      )
    ]
  },
  {
    titulo: "Cálculo diferencial en grupo",
    emailTutor: "laura.tutor@demo.com",
    alumnos: [
      ["Luis", "Gómez", "luis.gomez@demo.com"]
    ],
    lecciones: [
      clase("Límites", "Qué es acercarse a un valor.", "lim x→a f(x) = L", "Izquierda|Derecha|Continuidad", "10:00",
        "El límite describe hacia dónde va la función, no siempre el valor en el punto.",
        "Calcula lim x→2 (x² − 4) / (x − 2).",
        [["Al cancelar (x−2) en ese límite, el resultado es…", "0", "4", "2", "b"]]),
      clase("La derivada", "Pendiente de la recta tangente.", "f′(x) = lim h→0 [f(x+h) − f(x)] / h", "Pendiente|Tangente|Razón de cambio", "13:10",
        "La derivada es el límite del cociente incremental.",
        "Deriva f(x) = x² con la definición.",
        [["La derivada de x² es…", "x", "2x", "x²", "b"]]),
      clase("Reglas de derivación", "Suma, producto y cadena.", "(f·g)′ = f′g + fg′", "Suma|Producto|Cadena", "12:00",
        "No hace falta la definición en cada ejercicio: usa las reglas.",
        "Deriva (3x² + 1)⁵.",
        [["La regla del producto se usa cuando…", "Hay una suma", "Hay una multiplicación de funciones", "La función es constante", "b"]])
    ]
  },
  {
    titulo: "Estructuras de datos",
    emailTutor: "carlos.tutor@demo.com",
    alumnos: [
      ["Pedro", "Sánchez", "pedro.sanchez@demo.com"],
      ["Elena", "Cruz", "elena.cruz@demo.com"]
    ],
    lecciones: [
      clase("Listas", "Nodos, enlace al siguiente y recorrido.", "nodo → siguiente", "Nodo|Enlace|Recorrido", "09:40",
        "Cada nodo guarda un dato y la dirección del siguiente.",
        "Dibuja la lista 4 → 8 → 1 y elimina el 8.",
        [["En una lista simple, cada nodo apunta…", "A todos los demás", "Solo al siguiente", "Al anterior y al siguiente", "b"]]),
      clase("Pilas y colas", "LIFO y FIFO.", "push / pop", "Pila|Cola|Tope", "08:50",
        "La pila saca el último que entró. La cola saca el primero.",
        "Simula una cola con las llegadas A, B, C.",
        [["Una pila sigue el orden…", "FIFO", "LIFO", "Aleatorio", "b"]]),
      clase("Árboles", "Raíz, hijos y recorridos.", "altura = niveles − 1", "Raíz|Hoja|Inorden", "14:15",
        "Inorden visita izquierdo, raíz, derecho.",
        "Dibuja un árbol binario de búsqueda con 7, 3, 9.",
        [["En un árbol, la raíz es…", "Un nodo sin padre", "Siempre una hoja", "El último nodo", "a"]])
    ]
  },
  {
    titulo: "Álgebra lineal aplicada",
    descripcion: "Sistemas de ecuaciones, matrices y vectores con ejemplos de ingeniería.",
    modalidad: "presencial",
    cupo: 20,
    materia: "ACF0903",
    emailTutor: "laura.tutor@demo.com",
    alumnos: [
      ["Sofía", "Ramírez", "sofia.ramirez@demo.com"],
      ["Hugo", "Díaz", "hugo.diaz@demo.com"]
    ],
    lecciones: [
      clase("Sistemas de ecuaciones", "Dos ecuaciones, una solución.", "ax + by = c", "Intersección|Única|Infinitas", "09:10",
        "Cada ecuación es una recta. La solución es donde se cruzan.",
        "Resuelve x + y = 5, x − y = 1.",
        [["Si las rectas se cruzan en un punto, el sistema tiene…", "Ninguna solución", "Una solución", "Infinitas", "b"]]),
      clase("Matrices", "Suma y multiplicación.", "C = A · B", "Fila|Columna|Orden", "11:30",
        "Para multiplicar, las columnas de A deben coincidir con las filas de B.",
        "Multiplica una matriz 2×2 por el vector (1, 0).",
        [["Se pueden multiplicar A y B si…", "Tienen el mismo orden siempre", "Las columnas de A igualan las filas de B", "Son cuadradas únicamente", "b"]]),
      clase("Vectores", "Magnitud y dirección.", "|v| = √(x² + y²)", "Magnitud|Dirección|Suma", "08:20",
        "Sumar vectores es sumar componentes.",
        "Calcula la magnitud de (3, 4).",
        [["La magnitud de (3, 4) es…", "7", "5", "12", "b"]])
    ]
  },
  {
    titulo: "Programación orientada a objetos",
    descripcion: "Clases, objetos y herencia con ejercicios cortos.",
    modalidad: "online",
    cupo: 20,
    materia: "AED1286",
    emailTutor: "carlos.tutor@demo.com",
    alumnos: [
      ["Diego", "Navarro", "diego.navarro@demo.com"],
      ["Valeria", "Ortiz", "valeria.ortiz@demo.com"]
    ],
    lecciones: [
      clase("Clases y objetos", "El molde y las instancias.", "clase → objetos", "Clase|Objeto|Atributo", "10:25",
        "La clase describe los atributos. El objeto es un caso concreto.",
        "Modela una clase Alumno con nombre y matrícula.",
        [["Un objeto es…", "El archivo del programa", "Una instancia de una clase", "Un comentario", "b"]]),
      clase("Encapsulación", "Ocultar el estado.", "get / set", "Privado|Público|Método", "09:00",
        "El estado interno se cambia con métodos, no directamente.",
        "Protege el saldo de una clase Cuenta.",
        [["Encapsular sirve para…", "Borrar la clase", "Controlar cómo cambia el estado", "Evitar todos los métodos", "b"]]),
      clase("Herencia", "Reutilizar y especializar.", "clase Hija extends Base", "Base|Hija|Sobrescribir", "12:45",
        "La clase hija parte de la base y puede cambiar un método.",
        "Crea Figura y luego Círculo que calcule su área.",
        [["La herencia permite…", "Copiar la contraseña", "Reutilizar y especializar una clase", "Borrar atributos", "b"]])
    ]
  },
  {
    titulo: "Fundamentos de bases de datos",
    descripcion: "Tablas, llaves y consultas SQL básicas.",
    modalidad: "hibrida",
    cupo: 20,
    materia: "AEF1031",
    emailTutor: "carlos.tutor@demo.com",
    alumnos: [
      ["María", "López", "maria.lopez@demo.com"],
      ["Andrés", "Gil", "andres.gil@demo.com"]
    ],
    lecciones: [
      clase("Tablas y llaves", "Filas, columnas y la llave primaria.", "PK identifica la fila", "Tabla|Fila|Llave", "08:40",
        "La llave primaria no se repite y no queda vacía.",
        "Elige la llave de una tabla de alumnos.",
        [["La llave primaria…", "Puede repetirse", "Identifica cada fila", "Siempre es el nombre", "b"]]),
      clase("Consultas SQL", "Filtrar con SELECT y WHERE.", "SELECT columnas FROM tabla WHERE condición", "SELECT|WHERE|ORDER BY", "13:00",
        "WHERE se queda con las filas que cumplen la condición.",
        "Escribe la consulta de alumnos con promedio mayor a 8.",
        [["WHERE sirve para…", "Crear la base", "Filtrar filas", "Borrar la tabla", "b"]]),
      clase("Relaciones", "Uno a muchos con llave foránea.", "FK → PK", "Foránea|Uno a muchos|Integridad", "10:10",
        "La llave foránea apunta a la primaria de otra tabla.",
        "Relaciona Curso con Alumno inscrito.",
        [["Una llave foránea…", "Apunta a la llave de otra tabla", "Reemplaza la primaria", "No puede repetirse nunca", "a"]])
    ]
  }
];

async function usuario(conn, datos) {
  const [hay] = await conn.execute("SELECT id_usuario FROM usuarios WHERE email = ?", [datos.email]);
  if (hay.length) return hay[0].id_usuario;
  const [alta] = await conn.execute(
    "INSERT INTO usuarios (nombre, apellido, email, password_hash, rol) VALUES (?, ?, ?, ?, ?)",
    [datos.nombre, datos.apellido, datos.email, datos.hash, datos.rol]
  );
  return alta.insertId;
}

async function asegurarTutor(conn, datos) {
  const id = await usuario(conn, { ...datos, rol: "tutor" });
  const [perfil] = await conn.execute("SELECT 1 FROM tutores_perfiles WHERE id_usuario = ?", [id]);
  if (!perfil.length) {
    await conn.execute(
      `INSERT INTO tutores_perfiles
         (id_usuario, especialidad, departamento, cubiculo_ubicacion, biografia, destacado, estado_solicitud)
       VALUES (?, ?, ?, ?, ?, ?, 'aprobado')`,
      [id, datos.especialidad, datos.departamento, datos.ubicacion, datos.bio, datos.destacado ? 1 : 0]
    );
  }
  await conn.execute("UPDATE usuarios SET rol = 'tutor' WHERE id_usuario = ?", [id]);
  return id;
}

async function cursoId(conn, item, idTutor) {
  const [hay] = await conn.execute(
    "SELECT id_curso FROM cursos WHERE titulo = ? AND id_tutor = ?",
    [item.titulo, idTutor]
  );
  if (hay.length) return hay[0].id_curso;
  const [materia] = await conn.execute("SELECT id_materia FROM materias WHERE clave = ?", [item.materia || ""]);
  const [alta] = await conn.execute(
    `INSERT INTO cursos (id_tutor, id_materia, titulo, descripcion, modalidad, cupo_maximo, fecha_inicio)
     VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(CURDATE(), INTERVAL 7 DAY))`,
    [idTutor, materia[0] ? materia[0].id_materia : null, item.titulo, item.descripcion || item.titulo, item.modalidad || "presencial", item.cupo || 20]
  );
  return alta.insertId;
}

async function sembrarLecciones(conn, idCurso, lecciones) {
  const [hay] = await conn.execute("SELECT COUNT(*) AS n FROM lecciones WHERE id_curso = ?", [idCurso]);
  if (hay[0].n > 0) return;
  for (let i = 0; i < lecciones.length; i += 1) {
    const lec = lecciones[i];
    const [alta] = await conn.execute(
      `INSERT INTO lecciones (id_curso, numero, titulo, resumen, formula, puntos, duracion)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [idCurso, i + 1, lec.titulo, lec.resumen, lec.formula, lec.puntos, lec.duracion]
    );
    for (let r = 0; r < lec.recursos.length; r += 1) {
      const rec = lec.recursos[r];
      await conn.execute(
        "INSERT INTO recursos (id_leccion, tipo, titulo, detalle, extra, orden) VALUES (?, ?, ?, ?, ?, ?)",
        [alta.insertId, rec.tipo, rec.titulo, rec.detalle, rec.extra, r + 1]
      );
    }
    for (const pregunta of lec.preguntas) {
      await conn.execute(
        `INSERT INTO preguntas (id_leccion, enunciado, opcion_a, opcion_b, opcion_c, correcta)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [alta.insertId, pregunta[0], pregunta[1], pregunta[2], pregunta[3], pregunta[4]]
      );
    }
  }
}

async function inscribir(conn, idCurso, idAlumno) {
  const [hay] = await conn.execute(
    "SELECT estado FROM inscripciones WHERE id_curso = ? AND id_estudiante = ?",
    [idCurso, idAlumno]
  );
  if (!hay.length) {
    await conn.execute("INSERT INTO inscripciones (id_curso, id_estudiante) VALUES (?, ?)", [idCurso, idAlumno]);
  } else if (hay[0].estado !== "activa") {
    await conn.execute(
      "UPDATE inscripciones SET estado = 'activa' WHERE id_curso = ? AND id_estudiante = ?",
      [idCurso, idAlumno]
    );
  }
}

async function main() {
  const conn = await mysql.createConnection({
    host: !process.env.DB_HOST || process.env.DB_HOST === "localhost" ? "127.0.0.1" : process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "agenda_hub",
    multipleStatements: true,
    charset: "utf8mb4"
  });
  try {
    const ddl = fs.readFileSync(require("path").join(__dirname, "aula.sql"), "utf8");
    await conn.query(ddl);

    for (const item of CURSOS) {
      let idTutor;
      if (item.tutor) idTutor = await asegurarTutor(conn, item.tutor);
      else {
        const [fila] = await conn.execute("SELECT id_usuario FROM usuarios WHERE email = ?", [item.emailTutor]);
        if (!fila.length) throw new Error(`No existe el tutor ${item.emailTutor}. Ejecuta antes datos_prueba.sql.`);
        idTutor = fila[0].id_usuario;
      }
      if (!item.emailTutor && !item.tutor) throw new Error(item.titulo);
      if (!item.tutor) {
        const [fila] = await conn.execute("SELECT id_usuario FROM usuarios WHERE email = ?", [item.emailTutor]);
        if (!fila.length) throw new Error(`No existe el tutor ${item.emailTutor}.`);
        idTutor = fila[0].id_usuario;
      }

      const idCurso = await cursoId(conn, item, idTutor);
      await sembrarLecciones(conn, idCurso, item.lecciones);

      const alumnos = [];
      for (const [nombre, apellido, email] of item.alumnos || []) {
        const idAlumno = await usuario(conn, { nombre, apellido, email, hash: HASH_ALUMNO, rol: "estudiante" });
        await inscribir(conn, idCurso, idAlumno);
        alumnos.push({ email, id: idAlumno });
      }

      for (const [quien, contenido] of item.mensajes || []) {
        const idAutor = quien === "tutor"
          ? idTutor
          : (alumnos.find((a) => a.email === quien) || {}).id;
        if (!idAutor) continue;
        const [ya] = await conn.execute(
          "SELECT 1 FROM mensajes_curso WHERE id_curso = ? AND contenido = ?",
          [idCurso, contenido]
        );
        if (!ya.length) {
          await conn.execute(
            "INSERT INTO mensajes_curso (id_curso, id_autor, contenido) VALUES (?, ?, ?)",
            [idCurso, idAutor, contenido]
          );
        }
      }
      if (item.foro) {
        const [ya] = await conn.execute("SELECT 1 FROM foro WHERE id_curso = ? AND titulo = ?", [idCurso, item.foro[0]]);
        if (!ya.length && alumnos[0]) {
          await conn.execute(
            "INSERT INTO foro (id_curso, id_autor, titulo, contenido) VALUES (?, ?, ?, ?)",
            [idCurso, alumnos[0].id, item.foro[0], item.foro[1]]
          );
        }
      }
      console.log("listo:", item.titulo);
    }
  } finally {
    await conn.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
