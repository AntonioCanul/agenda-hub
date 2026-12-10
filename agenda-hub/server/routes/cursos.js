const fs = require("fs");
const path = require("path");
const routerSeguro = require("../middleware/routerSeguro");
const pool = require("../db");
const { requiereLogin, leerSesion } = require("../middleware/auth");

const router = routerSeguro();
const CARPETA_ENTREGAS = path.join(__dirname, "..", "..", "uploads", "entregas");
const CARPETA_RECURSOS = path.join(__dirname, "..", "..", "uploads", "recursos-leccion");
const texto = (valor) => (typeof valor === "string" ? valor.trim() : "");
const escaparLike = (s) => s.replace(/[\\%_]/g, "\\$&");
const MODALIDADES = ["presencial", "online", "hibrida"];
const ESTADOS_CURSO = ["publicado", "borrador", "cerrado"];

function idPositivo(valor) {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : null;
}

async function tutorAprobado(idUsuario) {
  const [filas] = await pool.execute(
    `SELECT 1 FROM usuarios u
       JOIN tutores_perfiles tp ON tp.id_usuario = u.id_usuario
      WHERE u.id_usuario = ? AND u.estado = 'activo' AND u.rol = 'tutor'
        AND tp.estado_solicitud = 'aprobado'`,
    [idUsuario]
  );
  return filas.length > 0;
}

const SELECT_CURSO = `
  SELECT c.id_curso AS id, c.titulo, c.descripcion, c.modalidad, c.cupo_maximo,
         c.estado, c.fecha_inicio, c.fecha_creacion, c.id_tutor,
         m.id_materia, m.clave AS materia_clave, m.nombre AS materia,
         u.nombre AS tutor_nombre, u.apellido AS tutor_apellido,
         tp.especialidad, tp.departamento, tp.biografia, tp.destacado,
         (SELECT COUNT(*) FROM inscripciones i
           WHERE i.id_curso = c.id_curso AND i.estado = 'activa') AS inscritos
    FROM cursos c
    JOIN usuarios u ON u.id_usuario = c.id_tutor
    JOIN tutores_perfiles tp ON tp.id_usuario = u.id_usuario AND tp.estado_solicitud = 'aprobado'
    LEFT JOIN materias m ON m.id_materia = c.id_materia
`;

function cupoDe(curso) {
  const inscritos = Number(curso.inscritos) || 0;
  const maximo = Number(curso.cupo_maximo) || 0;
  return {
    inscritos,
    maximo,
    disponibles: Math.max(0, maximo - inscritos),
    lleno: inscritos >= maximo
  };
}

function publicar(curso, sesion) {
  const cupo = cupoDe(curso);
  return {
    id: curso.id,
    titulo: curso.titulo,
    descripcion: curso.descripcion,
    modalidad: curso.modalidad,
    estado: curso.estado,
    fecha_inicio: curso.fecha_inicio,
    materia: curso.materia
      ? { id: curso.id_materia, clave: curso.materia_clave, nombre: curso.materia }
      : null,
    cupo,
    destacado: Number(curso.destacado) === 1,
    tutor: {
      id: curso.id_tutor,
      nombre: curso.tutor_nombre,
      apellido: curso.tutor_apellido,
      especialidad: curso.especialidad,
      departamento: curso.departamento
    },
    es_mio: Boolean(sesion && sesion.id === curso.id_tutor)
  };
}

// GET /api/cursos/filtros -> materias para el catálogo
router.get("/filtros", async (req, res) => {
  const [materias] = await pool.execute(
    "SELECT id_materia AS id, clave, nombre FROM materias ORDER BY nombre"
  );
  res.json({ materias, modalidades: MODALIDADES });
});

// GET /api/cursos/mios
router.get("/mios", requiereLogin, async (req, res) => {
  const [filas] = await pool.execute(
    `${SELECT_CURSO} WHERE c.id_tutor = ? ORDER BY c.fecha_creacion DESC`,
    [req.usuario.id]
  );
  res.json({ cursos: filas.map((c) => publicar(c, req.usuario)) });
});

// GET /api/cursos?q=&materia=&modalidad=&destacados=1&con_cupo=1
router.get("/", async (req, res) => {
  const q = texto(req.query.q).slice(0, 100);
  const materia = idPositivo(req.query.materia);
  const modalidad = texto(req.query.modalidad);
  const soloDestacados = req.query.destacados === "1";
  const conCupo = req.query.con_cupo === "1";

  if (req.query.materia && !materia)
    return res.status(400).json({ error: "La materia no es válida." });
  if (modalidad && !MODALIDADES.includes(modalidad))
    return res.status(400).json({ error: "La modalidad no es válida." });

  const condiciones = ["c.estado = 'publicado'", "u.estado = 'activo'", "u.rol = 'tutor'"];
  const params = [];

  if (q) {
    const like = `%${escaparLike(q)}%`;
    condiciones.push(`(
      c.titulo LIKE ? OR c.descripcion LIKE ?
      OR CONCAT(u.nombre, ' ', u.apellido) LIKE ?
      OR m.nombre LIKE ? OR m.clave LIKE ? OR tp.especialidad LIKE ?
    )`);
    params.push(like, like, like, like, like, like);
  }
  if (materia) {
    condiciones.push("c.id_materia = ?");
    params.push(materia);
  }
  if (modalidad) {
    condiciones.push("c.modalidad = ?");
    params.push(modalidad);
  }
  if (soloDestacados) condiciones.push("tp.destacado = 1");
  if (conCupo) {
    condiciones.push(`(
      SELECT COUNT(*) FROM inscripciones i
       WHERE i.id_curso = c.id_curso AND i.estado = 'activa'
    ) < c.cupo_maximo`);
  }

  const [filas] = await pool.execute(
    `${SELECT_CURSO}
      WHERE ${condiciones.join(" AND ")}
      ORDER BY tp.destacado DESC, c.fecha_creacion DESC
      LIMIT 60`,
    params
  );
  res.json({ cursos: filas.map((c) => publicar(c, leerSesion(req))) });
});

// GET /api/cursos/:id
router.get("/:id", async (req, res) => {
  const id = idPositivo(req.params.id);
  if (!id) return res.status(400).json({ error: "Curso no válido." });

  const [filas] = await pool.execute(`${SELECT_CURSO} WHERE c.id_curso = ?`, [id]);
  const curso = filas[0];
  if (!curso) return res.status(404).json({ error: "No encontramos ese curso." });

  const sesion = leerSesion(req);
  if (curso.estado !== "publicado" && !(sesion && sesion.id === curso.id_tutor))
    return res.status(404).json({ error: "No encontramos ese curso." });

  let inscrito = false;
  if (sesion) {
    const [ins] = await pool.execute(
      "SELECT 1 FROM inscripciones WHERE id_curso = ? AND id_estudiante = ? AND estado = 'activa'",
      [id, sesion.id]
    );
    inscrito = ins.length > 0;
  }

  const dato = publicar(curso, sesion);
  dato.biografia_tutor = curso.biografia;
  dato.inscrito = inscrito;
  dato.puede_chatear = dato.es_mio || inscrito;
  res.json({ curso: dato });
});

// PUT /api/cursos/:id (editar tutoría - solo el tutor dueño)
router.put("/:id", requiereLogin, async (req, res) => {
  const id = idPositivo(req.params.id);
  if (!id) return res.status(400).json({ error: "Curso no válido." });

  const [filas] = await pool.execute(
    `SELECT c.id_tutor,
            (SELECT COUNT(*) FROM inscripciones i WHERE i.id_curso = c.id_curso AND i.estado = 'activa') AS inscritos
       FROM cursos c WHERE c.id_curso = ?`,
    [id]
  );
  if (!filas.length) return res.status(404).json({ error: "No encontramos ese curso." });
  if (Number(filas[0].id_tutor) !== Number(req.usuario.id))
    return res.status(403).json({ error: "Solo el tutor creador puede editar esta tutoría." });

  const titulo = texto(req.body.titulo);
  const descripcion = texto(req.body.descripcion) || null;
  const modalidad = texto(req.body.modalidad) || "presencial";
  const cupo = Number(req.body.cupo_maximo);
  const materia = req.body.id_materia ? idPositivo(req.body.id_materia) : null;
  const fecha = texto(req.body.fecha_inicio) || null;
  const estado = texto(req.body.estado) || "publicado";

  if (!titulo) return res.status(400).json({ error: "Escribe el título de la tutoría." });
  if (titulo.length > 150 || (descripcion && descripcion.length > 4000))
    return res.status(400).json({ error: "El título o la descripción son demasiado largos." });
  if (!MODALIDADES.includes(modalidad))
    return res.status(400).json({ error: "Elige una modalidad válida." });
  if (!ESTADOS_CURSO.includes(estado))
    return res.status(400).json({ error: "Estado de tutoría no válido." });
  if (!Number.isInteger(cupo) || cupo < 1 || cupo > 200)
    return res.status(400).json({ error: "El límite de alumnos debe estar entre 1 y 200." });
  if (cupo < Number(filas[0].inscritos))
    return res.status(400).json({ error: `Ya hay ${filas[0].inscritos} alumnos inscritos; el cupo no puede ser menor.` });
  if (req.body.id_materia && !materia)
    return res.status(400).json({ error: "La materia no es válida." });
  if (fecha && !/^\d{4}-\d{2}-\d{2}$/.test(fecha))
    return res.status(400).json({ error: "La fecha de inicio no es válida." });

  if (materia) {
    const [existe] = await pool.execute("SELECT 1 FROM materias WHERE id_materia = ?", [materia]);
    if (!existe.length) return res.status(400).json({ error: "Esa materia no existe." });
  }

  await pool.execute(
    `UPDATE cursos
        SET id_materia = ?, titulo = ?, descripcion = ?, modalidad = ?,
            cupo_maximo = ?, fecha_inicio = ?, estado = ?
      WHERE id_curso = ?`,
    [materia, titulo, descripcion, modalidad, cupo, fecha, estado, id]
  );

  res.json({ id, mensaje: "Los cambios de la tutoría se guardaron correctamente." });
});

// DELETE /api/cursos/:id (solo quien creó el curso)
router.delete("/:id", requiereLogin, async (req, res) => {
  const id = idPositivo(req.params.id);
  if (!id) return res.status(400).json({ error: "Curso no válido." });

  const conn = await pool.getConnection();
  let archivos = [];
  try {
    await conn.beginTransaction();
    const [filas] = await conn.execute(
      "SELECT id_tutor FROM cursos WHERE id_curso = ? FOR UPDATE",
      [id]
    );
    if (!filas.length) {
      await conn.rollback();
      return res.status(404).json({ error: "No encontramos ese curso." });
    }
    if (Number(filas[0].id_tutor) !== Number(req.usuario.id)) {
      await conn.rollback();
      return res.status(403).json({ error: "Solo quien creó el curso puede eliminarlo." });
    }

    const [recursos] = await conn.execute(
      `SELECT r.archivo_guardado
         FROM recursos r
         JOIN lecciones l ON l.id_leccion = r.id_leccion
        WHERE l.id_curso = ? AND r.archivo_guardado IS NOT NULL`,
      [id]
    );
    const [entregas] = await conn.execute(
      `SELECT e.archivo_guardado
         FROM entregas e
         JOIN actividades a ON a.id_actividad = e.id_actividad
        WHERE a.id_curso = ?`,
      [id]
    );
    archivos = [
      ...recursos.map((recurso) => [CARPETA_RECURSOS, recurso.archivo_guardado]),
      ...entregas.map((entrega) => [CARPETA_ENTREGAS, entrega.archivo_guardado])
    ];
    await conn.execute("DELETE FROM cursos WHERE id_curso = ?", [id]);
    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }

  try {
    for (const [carpeta, nombre] of archivos) {
      const ruta = path.join(carpeta, path.basename(nombre));
      try {
        await fs.promises.unlink(ruta);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
  } catch (error) {
    console.error("El curso fue eliminado, pero no se pudieron limpiar todos los archivos asociados.", error);
    return res.status(500).json({ error: "El curso se eliminó, pero no se pudieron borrar todos los archivos asociados." });
  }
  res.json({ mensaje: "Curso eliminado junto con sus lecciones, actividades e inscripciones." });
});

// POST /api/cursos (tutor aprobado)
router.post("/", requiereLogin, async (req, res) => {
  if (!(await tutorAprobado(req.usuario.id)))
    return res.status(403).json({ error: "Solo un tutor aprobado puede publicar un curso." });

  const titulo = texto(req.body.titulo);
  const descripcion = texto(req.body.descripcion) || null;
  const modalidad = texto(req.body.modalidad) || "presencial";
  const cupo = Number(req.body.cupo_maximo);
  const materia = req.body.id_materia ? idPositivo(req.body.id_materia) : null;
  const fecha = texto(req.body.fecha_inicio) || null;

  if (!titulo) return res.status(400).json({ error: "Escribe el título del curso." });
  if (titulo.length > 150 || (descripcion && descripcion.length > 4000))
    return res.status(400).json({ error: "El título o la descripción son demasiado largos." });
  if (!MODALIDADES.includes(modalidad))
    return res.status(400).json({ error: "Elige una modalidad válida." });
  if (!Number.isInteger(cupo) || cupo < 1 || cupo > 200)
    return res.status(400).json({ error: "El límite de alumnos debe estar entre 1 y 200." });
  if (req.body.id_materia && !materia)
    return res.status(400).json({ error: "La materia no es válida." });
  if (fecha && !/^\d{4}-\d{2}-\d{2}$/.test(fecha))
    return res.status(400).json({ error: "La fecha de inicio no es válida." });
  if (materia) {
    const [existe] = await pool.execute("SELECT 1 FROM materias WHERE id_materia = ?", [materia]);
    if (!existe.length) return res.status(400).json({ error: "Esa materia no existe." });
  }

  const [resultado] = await pool.execute(
    `INSERT INTO cursos (id_tutor, id_materia, titulo, descripcion, modalidad, cupo_maximo, fecha_inicio)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.usuario.id, materia, titulo, descripcion, modalidad, cupo, fecha]
  );
  res.status(201).json({ id: resultado.insertId, mensaje: "Curso publicado en el catálogo." });
});

// POST /api/cursos/:id/inscripcion
router.post("/:id/inscripcion", requiereLogin, async (req, res) => {
  const id = idPositivo(req.params.id);
  if (!id) return res.status(400).json({ error: "Curso no válido." });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [filas] = await conn.execute(
      `SELECT id_tutor, cupo_maximo, estado FROM cursos WHERE id_curso = ? FOR UPDATE`,
      [id]
    );
    const curso = filas[0];
    if (!curso || curso.estado !== "publicado") {
      await conn.rollback();
      return res.status(404).json({ error: "Ese curso no está disponible." });
    }
    if (curso.id_tutor === req.usuario.id) {
      await conn.rollback();
      return res.status(400).json({ error: "No puedes inscribirte en tu propio curso." });
    }

    const [cuenta] = await conn.execute(
      "SELECT COUNT(*) AS n FROM inscripciones WHERE id_curso = ? AND estado = 'activa'",
      [id]
    );
    const [propia] = await conn.execute(
      "SELECT estado FROM inscripciones WHERE id_curso = ? AND id_estudiante = ?",
      [id, req.usuario.id]
    );
    const yaActiva = propia[0] && propia[0].estado === "activa";
    if (!yaActiva && cuenta[0].n >= curso.cupo_maximo) {
      await conn.rollback();
      return res.status(409).json({ error: "Este curso ya alcanzó el límite de alumnos." });
    }

    if (propia.length) {
      await conn.execute(
        "UPDATE inscripciones SET estado = 'activa', fecha_inscripcion = NOW() WHERE id_curso = ? AND id_estudiante = ?",
        [id, req.usuario.id]
      );
    } else {
      await conn.execute(
        "INSERT INTO inscripciones (id_curso, id_estudiante) VALUES (?, ?)",
        [id, req.usuario.id]
      );
    }
    await conn.commit();
    res.json({ mensaje: "Quedaste inscrito. Ya puedes usar el chat del curso." });
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
});

// DELETE /api/cursos/:id/inscripcion
router.delete("/:id/inscripcion", requiereLogin, async (req, res) => {
  const id = idPositivo(req.params.id);
  if (!id) return res.status(400).json({ error: "Curso no válido." });
  await pool.execute(
    "UPDATE inscripciones SET estado = 'cancelada' WHERE id_curso = ? AND id_estudiante = ? AND estado = 'activa'",
    [id, req.usuario.id]
  );
  res.json({ mensaje: "Cancelaste tu inscripción. El lugar quedó libre." });
});

async function miembroDelCurso(idCurso, idUsuario) {
  const [filas] = await pool.execute(
    `SELECT c.id_tutor,
            EXISTS(
              SELECT 1 FROM inscripciones i
               WHERE i.id_curso = c.id_curso AND i.id_estudiante = ? AND i.estado = 'activa'
            ) AS inscrito
       FROM cursos c WHERE c.id_curso = ?`,
    [idUsuario, idCurso]
  );
  if (!filas.length) return null;
  const fila = filas[0];
  return { esTutor: fila.id_tutor === idUsuario, inscrito: Number(fila.inscrito) === 1 };
}

// GET /api/cursos/:id/mensajes
router.get("/:id/mensajes", requiereLogin, async (req, res) => {
  const id = idPositivo(req.params.id);
  if (!id) return res.status(400).json({ error: "Curso no válido." });
  const acceso = await miembroDelCurso(id, req.usuario.id);
  if (!acceso) return res.status(404).json({ error: "No encontramos ese curso." });
  if (!acceso.esTutor && !acceso.inscrito)
    return res.status(403).json({ error: "El chat es solo para el tutor y los alumnos inscritos." });

  const [mensajes] = await pool.execute(
    `SELECT mc.id_mensaje AS id, mc.contenido, mc.fecha_envio,
            u.id_usuario AS autor_id, u.nombre, u.apellido,
            (u.id_usuario = c.id_tutor) AS es_tutor
       FROM mensajes_curso mc
       JOIN usuarios u ON u.id_usuario = mc.id_autor
       JOIN cursos c ON c.id_curso = mc.id_curso
      WHERE mc.id_curso = ?
      ORDER BY mc.id_mensaje DESC
      LIMIT 80`,
    [id]
  );
  mensajes.reverse();
  res.json({
    mensajes: mensajes.map((m) => ({
      id: m.id,
      contenido: m.contenido,
      fecha_envio: m.fecha_envio,
      es_mio: m.autor_id === req.usuario.id,
      es_tutor: Number(m.es_tutor) === 1,
      autor: `${m.nombre} ${m.apellido}`
    }))
  });
});

// POST /api/cursos/:id/mensajes
router.post("/:id/mensajes", requiereLogin, async (req, res) => {
  const id = idPositivo(req.params.id);
  if (!id) return res.status(400).json({ error: "Curso no válido." });
  const contenido = texto(req.body.contenido);
  if (!contenido) return res.status(400).json({ error: "Escribe un mensaje." });
  if (contenido.length > 2000) return res.status(400).json({ error: "El mensaje es demasiado largo." });

  const acceso = await miembroDelCurso(id, req.usuario.id);
  if (!acceso) return res.status(404).json({ error: "No encontramos ese curso." });
  if (!acceso.esTutor && !acceso.inscrito)
    return res.status(403).json({ error: "El chat es solo para el tutor y los alumnos inscritos." });

  const [resultado] = await pool.execute(
    "INSERT INTO mensajes_curso (id_curso, id_autor, contenido) VALUES (?, ?, ?)",
    [id, req.usuario.id, contenido]
  );
  res.status(201).json({ id: resultado.insertId });
});

module.exports = router;