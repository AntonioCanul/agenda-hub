const routerSeguro = require("../middleware/routerSeguro");
const bcrypt = require("bcryptjs");
const pool = require("../db");
const { requiereAdmin, leerSesion, crearSesion } = require("../middleware/auth");

const router = routerSeguro();
const texto = (valor) => (typeof valor === "string" ? valor.trim() : "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Los ENUM de la base de datos no llevan acentos ('Miercoles', 'Sabado')
const DIAS = ["Domingo", "Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado"];

// Escapa % y _ para que se busquen como texto normal dentro de un LIKE
const escaparLike = (s) => s.replace(/[\\%_]/g, "\\$&");

// POST /api/tutores/solicitud (con sesión activa o registrando cuenta nueva en un solo paso)
router.post("/solicitud", async (req, res) => {
  const especialidad = texto(req.body.especialidad);
  const departamento = texto(req.body.departamento) || null;
  const numEmpleado = texto(req.body.num_empleado_cedula) || null;
  const cubiculo = texto(req.body.cubiculo_ubicacion) || null;
  const biografia = texto(req.body.biografia) || null;

  if (!especialidad) return res.status(400).json({ error: "Indica tu especialidad." });
  if (especialidad.length > 150 || (departamento && departamento.length > 100) ||
      (numEmpleado && numEmpleado.length > 50) || (cubiculo && cubiculo.length > 100) ||
      (biografia && biografia.length > 3000))
    return res.status(400).json({ error: "Algún campo supera la longitud permitida." });

  const sesion = leerSesion(req);

  // CASO A: Usuario ya tiene sesión iniciada
  if (sesion) {
    const [existente] = await pool.execute(
      "SELECT estado_solicitud FROM tutores_perfiles WHERE id_usuario = ?",
      [sesion.id]
    );

    if (existente.length) {
      const estado = existente[0].estado_solicitud;
      if (estado === "pendiente") return res.status(409).json({ error: "Ya tienes una solicitud en revisión." });
      if (estado === "aprobado") return res.status(409).json({ error: "Tu solicitud ya fue aprobada." });

      await pool.execute(
        `UPDATE tutores_perfiles
            SET especialidad = ?, departamento = ?, num_empleado_cedula = ?, cubiculo_ubicacion = ?,
                biografia = ?, estado_solicitud = 'pendiente', fecha_solicitud = NOW()
          WHERE id_usuario = ?`,
        [especialidad, departamento, numEmpleado, cubiculo, biografia, sesion.id]
      );
      return res.json({ mensaje: "Tu solicitud fue enviada de nuevo y está en revisión." });
    }

    await pool.execute(
      `INSERT INTO tutores_perfiles
         (id_usuario, num_empleado_cedula, especialidad, cubiculo_ubicacion, departamento, biografia)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [sesion.id, numEmpleado, especialidad, cubiculo, departamento, biografia]
    );
    return res.status(201).json({ mensaje: "Solicitud enviada. Un administrador la revisará pronto." });
  }

  // CASO B: Visitante nuevo sin cuenta -> valida datos de registro y crea todo junto
  const nombre = texto(req.body.nombre);
  const apellido = texto(req.body.apellido);
  const email = texto(req.body.email).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";

  if (!nombre || !apellido || !email || !password)
    return res.status(400).json({ error: "Completa tus datos de cuenta (nombre, apellido, correo y contraseña)." });
  if (nombre.length > 100 || apellido.length > 100 || email.length > 150)
    return res.status(400).json({ error: "Algún dato de cuenta es demasiado largo." });
  if (!EMAIL_RE.test(email))
    return res.status(400).json({ error: "El correo electrónico no es válido." });
  if (password.length < 8 || password.length > 72)
    return res.status(400).json({ error: "La contraseña debe tener entre 8 y 72 caracteres." });

  const [correoExiste] = await pool.execute("SELECT id_usuario FROM usuarios WHERE email = ?", [email]);
  if (correoExiste.length)
    return res.status(409).json({ error: "Ya existe una cuenta con ese correo. Inicia sesión primero para enviar tu solicitud." });

  const hash = await bcrypt.hash(password, 10);
  const conn = await pool.getConnection();
  let nuevoId;

  try {
    await conn.beginTransaction();
    const [resUsuario] = await conn.execute(
      "INSERT INTO usuarios (nombre, apellido, email, password_hash) VALUES (?, ?, ?, ?)",
      [nombre, apellido, email, hash]
    );
    nuevoId = resUsuario.insertId;

    await conn.execute(
      `INSERT INTO tutores_perfiles
         (id_usuario, num_empleado_cedula, especialidad, cubiculo_ubicacion, departamento, biografia)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [nuevoId, numEmpleado, especialidad, cubiculo, departamento, biografia]
    );
    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }

  crearSesion(res, { id_usuario: nuevoId, rol: "estudiante" });
  return res.status(201).json({
    mensaje: "Cuenta creada y solicitud enviada. Un administrador la revisará pronto."
  });
});

// GET /api/tutores/solicitudes (solo administrador)
router.get("/solicitudes", requiereAdmin, async (req, res) => {
  const [solicitudes] = await pool.execute(
    `SELECT tp.id_usuario AS id, tp.especialidad, tp.departamento, tp.num_empleado_cedula,
            tp.cubiculo_ubicacion, tp.biografia, tp.fecha_solicitud,
            u.nombre, u.apellido, u.email
       FROM tutores_perfiles tp
       JOIN usuarios u ON u.id_usuario = tp.id_usuario
      WHERE tp.estado_solicitud = 'pendiente' AND u.estado = 'activo'
      ORDER BY tp.fecha_solicitud, tp.id_usuario`
  );
  res.json({ solicitudes });
});

// PATCH /api/tutores/solicitudes/:id (solo administrador)
router.patch("/solicitudes/:id", requiereAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const accion = texto(req.body.accion);
  if (!Number.isInteger(id) || id < 1)
    return res.status(400).json({ error: "La solicitud no es válida." });
  if (!["aprobar", "rechazar"].includes(accion))
    return res.status(400).json({ error: "Elige aprobar o rechazar la solicitud." });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [solicitudes] = await conn.execute(
      `SELECT estado_solicitud FROM tutores_perfiles
        WHERE id_usuario = ? FOR UPDATE`,
      [id]
    );
    if (!solicitudes.length) {
      await conn.rollback();
      return res.status(404).json({ error: "No encontramos esa solicitud." });
    }
    if (solicitudes[0].estado_solicitud !== "pendiente") {
      await conn.rollback();
      return res.status(409).json({ error: "La solicitud ya fue revisada." });
    }

    const aprobado = accion === "aprobar";
    await conn.execute(
      "UPDATE tutores_perfiles SET estado_solicitud = ? WHERE id_usuario = ?",
      [aprobado ? "aprobado" : "rechazado", id]
    );
    await conn.execute(
      "UPDATE usuarios SET rol = IF(rol = 'admin', 'admin', ?) WHERE id_usuario = ?",
      [aprobado ? "tutor" : "estudiante", id]
    );
    await conn.commit();
    res.json({ mensaje: aprobado ? "Solicitud aprobada. La cuenta ya tiene rol de tutor." : "Solicitud rechazada." });
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
});

// GET /api/tutores?q=texto&fecha=YYYY-MM-DD
// Lista tutores aprobados. Filtra por nombre, especialidad, materia o servicio, y por disponibilidad en una fecha.
router.get("/", async (req, res) => {
  const q = texto(req.query.q).slice(0, 100);
  const fecha = texto(req.query.fecha);

  const condiciones = [];
  const params = [];

  if (q) {
    const like = `%${escaparLike(q)}%`;
    condiciones.push(`(
      CONCAT(u.nombre, ' ', u.apellido) LIKE ?
      OR tp.especialidad LIKE ?
      OR EXISTS (
        SELECT 1 FROM servicios s
        LEFT JOIN materias_servicios ms ON ms.id_servicio = s.id_servicio
        LEFT JOIN materias m ON m.id_materia = ms.id_materia
        WHERE s.id_tutor = u.id_usuario AND s.estado = 'activo'
          AND (s.nombre_servicio LIKE ? OR m.nombre LIKE ? OR m.clave LIKE ?)
      )
    )`);
    params.push(like, like, like, like, like);
  }

  if (fecha) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(Date.parse(fecha)))
      return res.status(400).json({ error: "La fecha no es válida." });
    const dia = DIAS[new Date(`${fecha}T12:00:00`).getDay()];
    // Con horario abierto ese día (semanal o fecha específica) y sin bloqueo en esa fecha
    condiciones.push(`(
      EXISTS (
        SELECT 1 FROM horarios_disponibilidad h
        WHERE h.id_tutor = u.id_usuario AND h.es_bloqueo = 0
          AND (h.fecha_especifica = ? OR (h.fecha_especifica IS NULL AND h.dia_semana = ?))
      )
      AND NOT EXISTS (
        SELECT 1 FROM horarios_disponibilidad b
        WHERE b.id_tutor = u.id_usuario AND b.es_bloqueo = 1 AND b.fecha_especifica = ?
      )
    )`);
    params.push(fecha, dia, fecha);
  }

  const [tutores] = await pool.query(
    `SELECT u.id_usuario AS id, u.nombre, u.apellido,
            tp.especialidad, tp.departamento, tp.cubiculo_ubicacion AS ubicacion, tp.biografia,
            (SELECT ROUND(AVG(v.calificacion), 1) FROM valoraciones v WHERE v.id_tutor = u.id_usuario) AS promedio,
            (SELECT COUNT(*) FROM valoraciones v WHERE v.id_tutor = u.id_usuario) AS total_valoraciones
       FROM usuarios u
       JOIN tutores_perfiles tp ON tp.id_usuario = u.id_usuario AND tp.estado_solicitud = 'aprobado'
      WHERE u.estado = 'activo' AND u.rol = 'tutor'
        ${condiciones.length ? "AND " + condiciones.join(" AND ") : ""}
      ORDER BY promedio IS NULL, promedio DESC, u.nombre
      LIMIT 50`,
    params
  );

  // Servicios activos de los tutores encontrados (una sola consulta extra)
  if (tutores.length) {
    const [servicios] = await pool.query(
      `SELECT id_servicio AS id, id_tutor, nombre_servicio AS nombre, duracion_minutos AS duracion, modalidad
         FROM servicios WHERE estado = 'activo' AND id_tutor IN (?)
        ORDER BY nombre_servicio`,
      [tutores.map((t) => t.id)]
    );
    for (const t of tutores) t.servicios = servicios.filter((s) => s.id_tutor === t.id);
  }

  res.json({ tutores });
});

// GET /api/tutores/:id  -> perfil público de quien publica cursos
router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "Tutor no válido." });

  const [filas] = await pool.execute(
    `SELECT u.id_usuario AS id, u.nombre, u.apellido,
            tp.especialidad, tp.departamento, tp.cubiculo_ubicacion AS ubicacion,
            tp.biografia, tp.destacado,
            (SELECT ROUND(AVG(v.calificacion), 1) FROM valoraciones v WHERE v.id_tutor = u.id_usuario) AS promedio,
            (SELECT COUNT(*) FROM valoraciones v WHERE v.id_tutor = u.id_usuario) AS total_valoraciones
       FROM usuarios u
       JOIN tutores_perfiles tp ON tp.id_usuario = u.id_usuario AND tp.estado_solicitud = 'aprobado'
      WHERE u.id_usuario = ? AND u.estado = 'activo' AND u.rol = 'tutor'`,
    [id]
  );
  if (!filas.length) return res.status(404).json({ error: "No encontramos ese perfil." });

  const [cursos] = await pool.execute(
    `SELECT c.id_curso AS id, c.titulo, c.modalidad, c.cupo_maximo,
            m.nombre AS materia,
            (SELECT COUNT(*) FROM inscripciones i
              WHERE i.id_curso = c.id_curso AND i.estado = 'activa') AS inscritos
       FROM cursos c
       LEFT JOIN materias m ON m.id_materia = c.id_materia
      WHERE c.id_tutor = ? AND c.estado = 'publicado'
      ORDER BY c.fecha_creacion DESC`,
    [id]
  );

  const tutor = filas[0];
  tutor.destacado = Number(tutor.destacado) === 1;
  tutor.cursos = cursos.map((c) => ({
    id: c.id,
    titulo: c.titulo,
    modalidad: c.modalidad,
    materia: c.materia,
    cupo: {
      inscritos: Number(c.inscritos),
      maximo: c.cupo_maximo,
      disponibles: Math.max(0, c.cupo_maximo - Number(c.inscritos))
    }
  }));
  res.json({ tutor });
});

module.exports = router;
