const fs = require("fs");
const path = require("path");
const multer = require("multer");
const routerSeguro = require("../middleware/routerSeguro");
const pool = require("../db");
const { requiereLogin } = require("../middleware/auth");

const router = routerSeguro();
const texto = (valor) => (typeof valor === "string" ? valor.trim() : "");
const CARPETA_ENTREGAS = path.join(__dirname, "..", "..", "uploads", "entregas");
const CARPETA_RECURSOS = path.join(__dirname, "..", "..", "uploads", "recursos-leccion");
const EXTENSIONES = [".pdf", ".doc", ".docx", ".png", ".jpg", ".jpeg", ".txt", ".zip"];
fs.mkdirSync(CARPETA_ENTREGAS, { recursive: true });
fs.mkdirSync(CARPETA_RECURSOS, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: CARPETA_ENTREGAS,
    filename: (req, file, cb) => {
      const ext = EXTENSIONES.includes(path.extname(file.originalname).toLowerCase())
        ? path.extname(file.originalname).toLowerCase()
        : "";
      cb(null, `${Date.now()}-${Math.random().toString(16).slice(2)}${ext}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 }
});

function subirArchivo(req, res, next) {
  upload.single("archivo")(req, res, (error) => {
    if (error) return res.status(400).json({ error: "Sube un PDF, Word, imagen, TXT o ZIP de hasta 5 MB." });
    next();
  });
}

// Multer para material de apoyo del tutor en actividades (opcional, hasta 15 MB)
const uploadApoyo = multer({
  storage: multer.diskStorage({
    destination: CARPETA_RECURSOS,
    filename: (req, file, cb) => {
      const ext = EXTENSIONES.includes(path.extname(file.originalname).toLowerCase())
        ? path.extname(file.originalname).toLowerCase()
        : "";
      cb(null, `act-${Date.now()}-${Math.random().toString(16).slice(2)}${ext}`);
    }
  }),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!EXTENSIONES.includes(ext)) {
      return cb(new Error("El archivo debe ser PDF, Word, imagen, TXT o ZIP de hasta 15 MB."));
    }
    cb(null, true);
  }
});

function subirArchivoApoyoOpcional(req, res, next) {
  if (!req.is("multipart/form-data")) return next();
  uploadApoyo.single("archivo")(req, res, (error) => {
    if (error) return res.status(400).json({ error: error.message || "No se pudo subir el archivo de apoyo." });
    next();
  });
}

const subirPdf = multer({
  storage: multer.diskStorage({
    destination: CARPETA_RECURSOS,
    filename: (req, file, cb) => {
      cb(null, `${Date.now()}-${Math.random().toString(16).slice(2)}.pdf`);
    }
  }),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (extension !== ".pdf" || (file.mimetype && !["application/pdf", "application/octet-stream"].includes(file.mimetype))) {
      return cb(new Error("El apunte debe ser un archivo PDF de hasta 15 MB."));
    }
    cb(null, true);
  }
});

function subirApuntePdf(req, res, next) {
  subirPdf.single("archivo")(req, res, (error) => {
    if (error) return res.status(400).json({ error: error.message || "No se pudo subir el PDF." });
    next();
  });
}

function youtubeValido(valor) {
  try {
    const url = new URL(valor);
    if (url.protocol !== "https:") return false;
    if (!["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtu.be"].includes(url.hostname)) return false;
    const rutaVideo = url.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})$/);
    const id = url.hostname.endsWith("youtu.be")
      ? url.pathname.slice(1)
      : url.pathname === "/watch" ? url.searchParams.get("v")
      : rutaVideo ? rutaVideo[1]
      : null;
    return Boolean(id && /^[A-Za-z0-9_-]{11}$/.test(id));
  } catch {
    return false;
  }
}

function idPositivo(valor) {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : null;
}

async function borrarArchivoSeguro(carpeta, nombreArchivo) {
  if (!nombreArchivo) return;
  const ruta = path.join(carpeta, path.basename(nombreArchivo));
  try {
    await fs.promises.unlink(ruta);
  } catch (error) {
    if (error.code !== "ENOENT") console.error("No se pudo borrar archivo:", ruta, error);
  }
}

async function accesoCurso(idCurso, idUsuario) {
  const [filas] = await pool.execute(
    `SELECT c.id_curso AS id, c.titulo, c.descripcion, c.modalidad, c.cupo_maximo,
            c.estado, c.id_materia, c.id_tutor, c.fecha_inicio,
            u.nombre AS tutor_nombre, u.apellido AS tutor_apellido
       FROM cursos c
       JOIN usuarios u ON u.id_usuario = c.id_tutor
      WHERE c.id_curso = ? AND (c.estado = 'publicado' OR c.id_tutor = ?)`,
    [idCurso, idUsuario]
  );
  if (!filas.length) return null;
  const curso = filas[0];
  const esTutor = Number(curso.id_tutor) === Number(idUsuario);
  const [ins] = await pool.execute(
    "SELECT 1 FROM inscripciones WHERE id_curso = ? AND id_estudiante = ? AND estado = 'activa'",
    [idCurso, idUsuario]
  );
  return { curso, esTutor, inscrito: ins.length > 0, permitido: esTutor || ins.length > 0 };
}

async function leccionDelCurso(idCurso, idLeccion) {
  const [filas] = await pool.execute(
    "SELECT id_leccion, numero, titulo FROM lecciones WHERE id_leccion = ? AND id_curso = ?",
    [idLeccion, idCurso]
  );
  return filas[0] || null;
}

async function esTutorDelCurso(idCurso, idUsuario) {
  const [filas] = await pool.execute(
    "SELECT 1 FROM cursos WHERE id_curso = ? AND id_tutor = ?",
    [idCurso, idUsuario]
  );
  return filas.length > 0;
}

async function requiereTutorDeLeccion(req, res, next) {
  const idCurso = idPositivo(req.params.cursoId);
  const idLeccion = idPositivo(req.params.leccionId);
  if (!idCurso || !idLeccion) return res.status(400).json({ error: "Datos no válidos." });
  if (!(await esTutorDelCurso(idCurso, req.usuario.id)))
    return res.status(403).json({ error: "Solo el maestro puede agregar recursos." });
  if (!(await leccionDelCurso(idCurso, idLeccion)))
    return res.status(404).json({ error: "No encontramos esa lección." });
  next();
}

// GET /api/aula/mios
router.get("/mios", requiereLogin, async (req, res) => {
  const [filas] = await pool.execute(
    `SELECT c.id_curso AS id, c.titulo, c.fecha_inicio, c.modalidad, c.estado,
            u.nombre AS tutor_nombre, u.apellido AS tutor_apellido,
            (c.id_tutor = ?) AS es_mio,
            (SELECT COUNT(*) FROM lecciones l WHERE l.id_curso = c.id_curso) AS lecciones,
            (SELECT COUNT(*) FROM progreso_leccion p
               JOIN lecciones l ON l.id_leccion = p.id_leccion
              WHERE l.id_curso = c.id_curso AND p.id_usuario = ? AND p.completada = 1) AS completadas
       FROM cursos c
       JOIN usuarios u ON u.id_usuario = c.id_tutor
      WHERE (c.id_tutor = ? OR (c.estado = 'publicado' AND EXISTS (
          SELECT 1 FROM inscripciones i
           WHERE i.id_curso = c.id_curso AND i.id_estudiante = ? AND i.estado = 'activa'
        )))
      ORDER BY c.fecha_inicio IS NULL, c.fecha_inicio, c.titulo`,
    [req.usuario.id, req.usuario.id, req.usuario.id, req.usuario.id]
  );
  res.json({
    cursos: filas.map((c) => {
      const total = Number(c.lecciones) || 0;
      const hechas = Number(c.completadas) || 0;
      return {
        id: c.id,
        titulo: c.titulo,
        fecha_inicio: c.fecha_inicio,
        modalidad: c.modalidad,
        estado: c.estado,
        es_mio: Number(c.es_mio) === 1,
        tutor: `${c.tutor_nombre} ${c.tutor_apellido}`,
        progreso: total ? Math.round((hechas / total) * 100) : 0,
        lecciones: total
      };
    })
  });
});

// GET /api/aula/:cursoId?leccion=2
router.get("/:cursoId", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  if (!idCurso) return res.status(400).json({ error: "Curso no válido." });
  const acceso = await accesoCurso(idCurso, req.usuario.id);
  if (!acceso) return res.status(404).json({ error: "No encontramos ese curso." });
  if (!acceso.permitido)
    return res.status(403).json({ error: "Entra con la cuenta del maestro o de un alumno inscrito en este curso." });

  const infoCurso = {
    id: acceso.curso.id,
    titulo: acceso.curso.titulo,
    descripcion: acceso.curso.descripcion,
    modalidad: acceso.curso.modalidad,
    estado: acceso.curso.estado,
    fecha_inicio: acceso.curso.fecha_inicio,
    materia: acceso.curso.id_materia ? { id: acceso.curso.id_materia } : null,
    cupo: { maximo: acceso.curso.cupo_maximo },
    tutor: `${acceso.curso.tutor_nombre} ${acceso.curso.tutor_apellido}`
  };

  const [lecciones] = await pool.execute(
    `SELECT l.id_leccion AS id, l.numero, l.titulo, l.resumen, l.formula, l.puntos, l.duracion,
            EXISTS(
              SELECT 1 FROM progreso_leccion p
               WHERE p.id_leccion = l.id_leccion AND p.id_usuario = ? AND p.completada = 1
            ) AS completada
       FROM lecciones l
      WHERE l.id_curso = ?
      ORDER BY l.numero`,
    [req.usuario.id, idCurso]
  );
  if (!lecciones.length) {
    const [personas] = await pool.execute(
      `SELECT u.id_usuario AS id, u.nombre, u.apellido, 'alumno' AS rol
         FROM inscripciones i
         JOIN usuarios u ON u.id_usuario = i.id_estudiante
        WHERE i.id_curso = ? AND i.estado = 'activa'
        UNION ALL
        SELECT u.id_usuario, u.nombre, u.apellido, 'tutor'
         FROM usuarios u WHERE u.id_usuario = ?
        ORDER BY rol DESC, nombre`,
      [idCurso, acceso.curso.id_tutor]
    );
    return res.json({
      rol: acceso.esTutor ? "tutor" : "alumno",
      curso: infoCurso,
      progreso: 0,
      participantes: personas.map((p) => ({
        id: p.id,
        nombre: `${p.nombre} ${p.apellido}`,
        rol: p.rol,
        es_mio: Number(p.id) === Number(req.usuario.id)
      })),
      lecciones: [],
      leccionNumero: null,
      anterior: null,
      siguiente: null,
      preguntas: [],
      nota: "",
      resultado: null,
      foro: [],
      calificaciones: [],
      actividades: [],
      evaluaciones: []
    });
  }

  const pedida = idPositivo(req.query.leccion);
  const actual = lecciones.find((l) => l.numero === pedida) || lecciones[0];
  const indice = lecciones.findIndex((l) => l.id === actual.id);

  const [recursos] = await pool.execute(
    `SELECT r.id_recurso AS id, r.id_leccion, r.tipo, r.titulo, r.detalle, r.extra, r.archivo_guardado
       FROM recursos r
       JOIN lecciones l ON l.id_leccion = r.id_leccion
      WHERE l.id_curso = ?
      ORDER BY l.numero, r.orden, r.id_recurso`,
    [idCurso]
  );
  const [preguntas] = await pool.execute(
    `SELECT id_pregunta AS id, enunciado, opcion_a, opcion_b, opcion_c
       FROM preguntas WHERE id_leccion = ? ORDER BY id_pregunta`,
    [actual.id]
  );
  const [nota] = await pool.execute(
    "SELECT texto FROM notas_leccion WHERE id_usuario = ? AND id_leccion = ?",
    [req.usuario.id, actual.id]
  );
  const [resultado] = await pool.execute(
    "SELECT puntaje FROM calificaciones WHERE id_usuario = ? AND id_leccion = ?",
    [req.usuario.id, actual.id]
  );
  const [foro] = await pool.execute(
    `SELECT f.id_foro AS id, f.titulo, f.contenido, f.fecha_envio,
            CONCAT(u.nombre, ' ', u.apellido) AS autor,
            (u.id_usuario = ?) AS es_mio
       FROM foro f
       JOIN usuarios u ON u.id_usuario = f.id_autor
      WHERE f.id_curso = ?
      ORDER BY f.id_foro DESC
      LIMIT 30`,
    [acceso.curso.id_tutor, idCurso]
  );
  const [personas] = await pool.execute(
    `SELECT u.id_usuario AS id, u.nombre, u.apellido, 'alumno' AS rol
       FROM inscripciones i
       JOIN usuarios u ON u.id_usuario = i.id_estudiante
      WHERE i.id_curso = ? AND i.estado = 'activa'
      UNION ALL
      SELECT u.id_usuario, u.nombre, u.apellido, 'tutor'
       FROM usuarios u WHERE u.id_usuario = ?
      ORDER BY rol DESC, nombre`,
    [idCurso, acceso.curso.id_tutor]
  );
  const [calificaciones] = await pool.execute(
    `SELECT u.id_usuario AS id_usuario, CONCAT(u.nombre, ' ', u.apellido) AS alumno,
            l.id_leccion, l.numero, l.titulo AS leccion, c.puntaje
       FROM inscripciones i
       JOIN usuarios u ON u.id_usuario = i.id_estudiante
       JOIN lecciones l ON l.id_curso = i.id_curso
       LEFT JOIN calificaciones c ON c.id_usuario = u.id_usuario AND c.id_leccion = l.id_leccion
      WHERE i.id_curso = ? AND i.estado = 'activa'
        AND (? = 1 OR u.id_usuario = ?)
      ORDER BY alumno, l.numero`,
    [idCurso, acceso.esTutor ? 1 : 0, req.usuario.id]
  );

  const [actividades] = await pool.execute(
    `SELECT a.id_actividad AS id, a.titulo, a.descripcion, a.fecha_entrega,
            a.nombre_archivo, a.archivo_guardado, a.id_leccion, l.numero
       FROM actividades a
       LEFT JOIN lecciones l ON l.id_leccion = a.id_leccion
      WHERE a.id_curso = ?
      ORDER BY a.id_actividad DESC`,
    [idCurso]
  );
  const [entregas] = await pool.execute(
    `SELECT e.id_entrega AS id, e.id_actividad, e.comentario, e.nombre_archivo, e.fecha_envio,
            e.id_estudiante, CONCAT(u.nombre, ' ', u.apellido) AS alumno
       FROM entregas e
       JOIN actividades a ON a.id_actividad = e.id_actividad
       JOIN usuarios u ON u.id_usuario = e.id_estudiante
      WHERE a.id_curso = ? AND (? = 1 OR e.id_estudiante = ?)`,
    [idCurso, acceso.esTutor ? 1 : 0, req.usuario.id]
  );
  const [evaluaciones] = await pool.execute(
    `SELECT e.id_evaluacion AS id, e.titulo, e.descripcion, e.id_leccion, l.numero
       FROM evaluaciones e
       LEFT JOIN lecciones l ON l.id_leccion = e.id_leccion
      WHERE e.id_curso = ?
      ORDER BY e.id_evaluacion DESC`,
    [idCurso]
  );
  const [preguntasEval] = await pool.execute(
    `SELECT p.id_pregunta AS id, p.id_evaluacion, p.enunciado, p.opcion_a, p.opcion_b, p.opcion_c, p.correcta
       FROM preguntas_eval p
       JOIN evaluaciones e ON e.id_evaluacion = p.id_evaluacion
      WHERE e.id_curso = ?
      ORDER BY p.id_pregunta`,
    [idCurso]
  );
  const [intentos] = await pool.execute(
    `SELECT i.id_evaluacion, i.puntaje, i.id_usuario, CONCAT(u.nombre, ' ', u.apellido) AS alumno
       FROM intentos_eval i
       JOIN evaluaciones e ON e.id_evaluacion = i.id_evaluacion
       JOIN usuarios u ON u.id_usuario = i.id_usuario
      WHERE e.id_curso = ? AND (? = 1 OR i.id_usuario = ?)`,
    [idCurso, acceso.esTutor ? 1 : 0, req.usuario.id]
  );

  const hechas = lecciones.filter((l) => Number(l.completada) === 1).length;
  const porLeccion = new Map();
  for (const recurso of recursos) {
    if (!porLeccion.has(recurso.id_leccion)) porLeccion.set(recurso.id_leccion, []);
    porLeccion.get(recurso.id_leccion).push({
      id: recurso.id,
      tipo: recurso.tipo,
      titulo: recurso.titulo,
      detalle: recurso.detalle,
      extra: recurso.extra,
      archivoUrl: recurso.archivo_guardado
        ? `/api/aula/${idCurso}/recursos/${recurso.id}/archivo`
        : null
    });
  }

  res.json({
    rol: acceso.esTutor ? "tutor" : "alumno",
    curso: infoCurso,
    progreso: Math.round((hechas / lecciones.length) * 100),
    participantes: personas.map((p) => ({
      id: p.id,
      nombre: `${p.nombre} ${p.apellido}`,
      rol: p.rol,
      es_mio: Number(p.id) === Number(req.usuario.id)
    })),
    lecciones: lecciones.map((l) => ({
      id: l.id,
      numero: l.numero,
      titulo: l.titulo,
      resumen: l.resumen,
      formula: l.formula,
      puntos: l.puntos,
      duracion: l.duracion,
      completada: Number(l.completada) === 1,
      recursos: porLeccion.get(l.id) || []
    })),
    leccionNumero: actual.numero,
    anterior: indice > 0 ? lecciones[indice - 1].numero : null,
    siguiente: indice < lecciones.length - 1 ? lecciones[indice + 1].numero : null,
    preguntas,
    nota: nota[0] ? nota[0].texto : "",
    resultado: resultado[0] ? resultado[0].puntaje : null,
    foro: foro.map((f) => ({
      id: f.id,
      titulo: f.titulo,
      contenido: f.contenido,
      fecha_envio: f.fecha_envio,
      autor: f.autor,
      es_tutor: Number(f.es_mio) === 1
    })),
    calificaciones: calificaciones.map((c) => ({
      alumno: c.alumno,
      numero: c.numero,
      leccion: c.leccion,
      puntaje: c.puntaje === null || c.puntaje === undefined ? null : Number(c.puntaje)
    })),
    actividades: actividades.map((a) => ({
      id: a.id,
      titulo: a.titulo,
      descripcion: a.descripcion,
      fecha_entrega: a.fecha_entrega,
      archivoNombre: a.nombre_archivo || null,
      archivoUrl: a.archivo_guardado
        ? `/api/aula/${idCurso}/actividades/${a.id}/archivo`
        : null,
      leccionId: a.id_leccion,
      numero: a.numero,
      entregas: entregas
        .filter((e) => e.id_actividad === a.id)
        .map((e) => ({
          id: e.id,
          alumno: e.alumno,
          nombre: e.nombre_archivo,
          comentario: e.comentario,
          fecha: e.fecha_envio,
          mia: Number(e.id_estudiante) === Number(req.usuario.id)
        }))
    })),
    evaluaciones: evaluaciones.map((e) => ({
      id: e.id,
      titulo: e.titulo,
      descripcion: e.descripcion,
      leccionId: e.id_leccion,
      numero: e.numero,
      preguntas: preguntasEval
        .filter((p) => p.id_evaluacion === e.id)
        .map((p) => ({
          id: p.id,
          enunciado: p.enunciado,
          opcion_a: p.opcion_a,
          opcion_b: p.opcion_b,
          opcion_c: p.opcion_c,
          correcta: acceso.esTutor ? p.correcta : undefined
        })),
      intentos: intentos
        .filter((i) => i.id_evaluacion === e.id)
        .map((i) => ({
          alumno: i.alumno,
          puntaje: Number(i.puntaje),
          mio: Number(i.id_usuario) === Number(req.usuario.id)
        }))
    }))
  });
});

function preguntasNuevas(lista) {
  if (!Array.isArray(lista) || lista.length < 1 || lista.length > 8) return null;
  const salida = [];
  for (const item of lista) {
    if (!item || typeof item !== "object") return null;
    const enunciado = texto(item.enunciado);
    const opcionA = texto(item.opcion_a);
    const opcionB = texto(item.opcion_b);
    const opcionC = texto(item.opcion_c);
    const correcta = texto(item.correcta).toLowerCase();
    if (!enunciado || !opcionA || !opcionB || !opcionC) return null;
    if (!["a", "b", "c"].includes(correcta)) return null;
    if (enunciado.length > 300 || opcionA.length > 200 || opcionB.length > 200 || opcionC.length > 200) return null;
    salida.push([enunciado, opcionA, opcionB, opcionC, correcta]);
  }
  return salida;
}

async function leccionOpcional(idCurso, valor) {
  if (!valor) return null;
  const id = idPositivo(valor);
  if (!id) return false;
  const leccion = await leccionDelCurso(idCurso, id);
  return leccion ? leccion.id_leccion : false;
}

router.post("/:cursoId/lecciones", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const titulo = texto(req.body.titulo);
  const resumen = texto(req.body.resumen) || null;
  const formula = texto(req.body.formula) || null;
  const puntos = texto(req.body.puntos) || null;
  const duracion = texto(req.body.duracion) || "08:00";
  if (!idCurso) return res.status(400).json({ error: "Curso no válido." });
  if (!titulo) return res.status(400).json({ error: "Escribe el título de la lección." });
  if (titulo.length > 150 || (resumen && resumen.length > 500) ||
      (formula && formula.length > 200) || (puntos && puntos.length > 300))
    return res.status(400).json({ error: "El contenido de la lección supera el límite permitido." });
  if (!/^\d{1,3}:[0-5]\d$/.test(duracion))
    return res.status(400).json({ error: "La duración debe tener el formato minutos:segundos." });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [cursos] = await conn.execute(
      "SELECT id_curso FROM cursos WHERE id_curso = ? AND id_tutor = ? FOR UPDATE",
      [idCurso, req.usuario.id]
    );
    if (!cursos.length) {
      await conn.rollback();
      return res.status(403).json({ error: "Solo el maestro puede administrar las lecciones." });
    }
    const [numeros] = await conn.execute(
      "SELECT COALESCE(MAX(numero), 0) + 1 AS numero FROM lecciones WHERE id_curso = ?",
      [idCurso]
    );
    const numero = Number(numeros[0].numero);
    const [resultado] = await conn.execute(
      `INSERT INTO lecciones (id_curso, numero, titulo, resumen, formula, puntos, duracion)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [idCurso, numero, titulo, resumen, formula, puntos, duracion]
    );
    await conn.commit();
    res.status(201).json({ id: resultado.insertId, numero, mensaje: "Lección creada." });
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
});

// PUT /api/aula/:cursoId/lecciones/:leccionId (editar lección existente)
router.put("/:cursoId/lecciones/:leccionId", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idLeccion = idPositivo(req.params.leccionId);
  const titulo = texto(req.body.titulo);
  const resumen = texto(req.body.resumen) || null;
  const formula = texto(req.body.formula) || null;
  const puntos = texto(req.body.puntos) || null;
  const duracion = texto(req.body.duracion) || "08:00";

  if (!idCurso || !idLeccion) return res.status(400).json({ error: "Datos no válidos." });
  if (!titulo) return res.status(400).json({ error: "Escribe el título de la lección." });
  if (titulo.length > 150 || (resumen && resumen.length > 500) ||
      (formula && formula.length > 200) || (puntos && puntos.length > 300))
    return res.status(400).json({ error: "El contenido de la lección supera el límite permitido." });
  if (!/^\d{1,3}:[0-5]\d$/.test(duracion))
    return res.status(400).json({ error: "La duración debe tener el formato minutos:segundos." });

  if (!(await esTutorDelCurso(idCurso, req.usuario.id)))
    return res.status(403).json({ error: "Solo el maestro puede editar las lecciones." });
  if (!(await leccionDelCurso(idCurso, idLeccion)))
    return res.status(404).json({ error: "No encontramos esa lección." });

  await pool.execute(
    `UPDATE lecciones
        SET titulo = ?, resumen = ?, formula = ?, puntos = ?, duracion = ?
      WHERE id_leccion = ? AND id_curso = ?`,
    [titulo, resumen, formula, puntos, duracion, idLeccion, idCurso]
  );
  res.json({ mensaje: "Lección actualizada." });
});

router.delete("/:cursoId/lecciones/:leccionId", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idLeccion = idPositivo(req.params.leccionId);
  if (!idCurso || !idLeccion) return res.status(400).json({ error: "Datos no válidos." });
  if (!(await esTutorDelCurso(idCurso, req.usuario.id)))
    return res.status(403).json({ error: "Solo el maestro puede administrar las lecciones." });
  const leccion = await leccionDelCurso(idCurso, idLeccion);
  if (!leccion) return res.status(404).json({ error: "No encontramos esa lección." });
  const [recursos] = await pool.execute(
    "SELECT archivo_guardado FROM recursos WHERE id_leccion = ? AND archivo_guardado IS NOT NULL",
    [idLeccion]
  );
  await pool.execute("DELETE FROM lecciones WHERE id_leccion = ? AND id_curso = ?", [idLeccion, idCurso]);
  for (const recurso of recursos) {
    await borrarArchivoSeguro(CARPETA_RECURSOS, recurso.archivo_guardado);
  }
  res.json({ mensaje: "Lección eliminada. Sus actividades y evaluaciones quedaron desvinculadas del curso." });
});

router.post("/:cursoId/lecciones/:leccionId/recursos/video", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idLeccion = idPositivo(req.params.leccionId);
  const titulo = texto(req.body.titulo);
  const url = texto(req.body.url);
  if (!idCurso || !idLeccion) return res.status(400).json({ error: "Datos no válidos." });
  if (!titulo || titulo.length > 150) return res.status(400).json({ error: "Escribe un título de hasta 150 caracteres." });
  if (url.length > 2000) return res.status(400).json({ error: "El enlace supera el límite permitido." });
  if (!youtubeValido(url)) return res.status(400).json({ error: "Usa un enlace válido de YouTube." });
  if (!(await esTutorDelCurso(idCurso, req.usuario.id)))
    return res.status(403).json({ error: "Solo el maestro puede agregar recursos." });
  if (!(await leccionDelCurso(idCurso, idLeccion)))
    return res.status(404).json({ error: "No encontramos esa lección." });

  const [resultado] = await pool.execute(
    "INSERT INTO recursos (id_leccion, tipo, titulo, detalle) VALUES (?, 'video', ?, ?)",
    [idLeccion, titulo, url]
  );
  res.status(201).json({ id: resultado.insertId, mensaje: "Video agregado a la lección." });
});

router.post("/:cursoId/lecciones/:leccionId/recursos/pdf", requiereLogin, requiereTutorDeLeccion, subirApuntePdf, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idLeccion = idPositivo(req.params.leccionId);
  if (!idCurso || !idLeccion) {
    if (req.file) await borrarArchivoSeguro(CARPETA_RECURSOS, req.file.filename);
    return res.status(400).json({ error: "Datos no válidos." });
  }
  if (!req.file) return res.status(400).json({ error: "Selecciona un PDF de hasta 15 MB." });
  const titulo = texto(req.body.titulo);
  if (!titulo || titulo.length > 150) {
    await borrarArchivoSeguro(CARPETA_RECURSOS, req.file.filename);
    return res.status(400).json({ error: "Escribe un título de hasta 150 caracteres." });
  }

  try {
    const [resultado] = await pool.execute(
      "INSERT INTO recursos (id_leccion, tipo, titulo, archivo_guardado) VALUES (?, 'pdf', ?, ?)",
      [idLeccion, titulo, req.file.filename]
    );
    res.status(201).json({ id: resultado.insertId, mensaje: "Apunte PDF agregado a la lección." });
  } catch (error) {
    await borrarArchivoSeguro(CARPETA_RECURSOS, req.file.filename);
    throw error;
  }
});

router.get("/:cursoId/recursos/:recursoId/archivo", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idRecurso = idPositivo(req.params.recursoId);
  if (!idCurso || !idRecurso) return res.status(400).json({ error: "Datos no válidos." });
  const acceso = await accesoCurso(idCurso, req.usuario.id);
  if (!acceso || !acceso.permitido) return res.status(403).json({ error: "No perteneces a este curso." });

  const [filas] = await pool.execute(
    `SELECT r.archivo_guardado
       FROM recursos r
       JOIN lecciones l ON l.id_leccion = r.id_leccion
      WHERE r.id_recurso = ? AND l.id_curso = ? AND r.archivo_guardado IS NOT NULL`,
    [idRecurso, idCurso]
  );
  const archivo = filas[0] && filas[0].archivo_guardado;
  if (!archivo) return res.status(404).json({ error: "No encontramos ese apunte PDF." });
  const ruta = path.join(CARPETA_RECURSOS, path.basename(archivo));
  if (!fs.existsSync(ruta)) return res.status(404).json({ error: "El archivo ya no está en el servidor." });
  res.sendFile(ruta);
});

router.delete("/:cursoId/recursos/:recursoId", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idRecurso = idPositivo(req.params.recursoId);
  if (!idCurso || !idRecurso) return res.status(400).json({ error: "Datos no válidos." });
  if (!(await esTutorDelCurso(idCurso, req.usuario.id)))
    return res.status(403).json({ error: "Solo el maestro puede eliminar recursos." });
  const [filas] = await pool.execute(
    `SELECT r.archivo_guardado
       FROM recursos r
       JOIN lecciones l ON l.id_leccion = r.id_leccion
      WHERE r.id_recurso = ? AND l.id_curso = ?`,
    [idRecurso, idCurso]
  );
  if (!filas.length) return res.status(404).json({ error: "No encontramos ese recurso." });
  await pool.execute("DELETE FROM recursos WHERE id_recurso = ?", [idRecurso]);
  if (filas[0].archivo_guardado) {
    await borrarArchivoSeguro(CARPETA_RECURSOS, filas[0].archivo_guardado);
  }
  res.json({ mensaje: "Recurso eliminado." });
});

// PATCH /api/aula/:cursoId/lecciones/:leccionId/recursos/reordenar
router.patch("/:cursoId/lecciones/:leccionId/recursos/reordenar", requiereLogin, requiereTutorDeLeccion, async (req, res) => {
  const idLeccion = idPositivo(req.params.leccionId);
  const ordenIds = Array.isArray(req.body.orden) ? req.body.orden.map(idPositivo).filter(Boolean) : [];
  if (!ordenIds.length) return res.status(400).json({ error: "Lista de orden no válida." });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (let i = 0; i < ordenIds.length; i++) {
      await conn.execute(
        "UPDATE recursos SET orden = ? WHERE id_recurso = ? AND id_leccion = ?",
        [i + 1, ordenIds[i], idLeccion]
      );
    }
    await conn.commit();
    res.json({ mensaje: "Orden actualizado." });
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
});

// POST /api/aula/:cursoId/actividades (soporta JSON o FormData con archivo de apoyo)
router.post("/:cursoId/actividades", requiereLogin, subirArchivoApoyoOpcional, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const titulo = texto(req.body.titulo);
  const descripcion = texto(req.body.descripcion);
  const fecha = texto(req.body.fecha_entrega) || null;

  if (!idCurso) {
    if (req.file) await borrarArchivoSeguro(CARPETA_RECURSOS, req.file.filename);
    return res.status(400).json({ error: "Curso no válido." });
  }
  if (!titulo || !descripcion) {
    if (req.file) await borrarArchivoSeguro(CARPETA_RECURSOS, req.file.filename);
    return res.status(400).json({ error: "Escribe el título y las instrucciones." });
  }
  if (titulo.length > 150 || descripcion.length > 2000) {
    if (req.file) await borrarArchivoSeguro(CARPETA_RECURSOS, req.file.filename);
    return res.status(400).json({ error: "El texto de la actividad es demasiado largo." });
  }
  if (fecha && !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    if (req.file) await borrarArchivoSeguro(CARPETA_RECURSOS, req.file.filename);
    return res.status(400).json({ error: "La fecha de entrega no es válida." });
  }

  const acceso = await accesoCurso(idCurso, req.usuario.id);
  if (!acceso || !acceso.esTutor) {
    if (req.file) await borrarArchivoSeguro(CARPETA_RECURSOS, req.file.filename);
    return res.status(403).json({ error: "Solo el maestro puede crear actividades." });
  }
  const leccion = await leccionOpcional(idCurso, req.body.leccionId);
  if (leccion === false) {
    if (req.file) await borrarArchivoSeguro(CARPETA_RECURSOS, req.file.filename);
    return res.status(400).json({ error: "La clase no pertenece a este curso." });
  }

  const nombreArchivo = req.file ? path.basename(req.file.originalname).slice(0, 180) : null;
  const archivoGuardado = req.file ? req.file.filename : null;

  try {
    const [resultado] = await pool.execute(
      `INSERT INTO actividades (id_curso, id_leccion, titulo, descripcion, fecha_entrega, nombre_archivo, archivo_guardado)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [idCurso, leccion, titulo, descripcion, fecha, nombreArchivo, archivoGuardado]
    );
    res.status(201).json({ id: resultado.insertId, mensaje: "Actividad publicada." });
  } catch (error) {
    if (req.file) await borrarArchivoSeguro(CARPETA_RECURSOS, req.file.filename);
    throw error;
  }
});

// GET /api/aula/:cursoId/actividades/:actividadId/archivo (descargar archivo guía del tutor)
router.get("/:cursoId/actividades/:actividadId/archivo", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idActividad = idPositivo(req.params.actividadId);
  if (!idCurso || !idActividad) return res.status(400).json({ error: "Datos no válidos." });

  const acceso = await accesoCurso(idCurso, req.usuario.id);
  if (!acceso || !acceso.permitido) return res.status(403).json({ error: "No perteneces a este curso." });

  const [filas] = await pool.execute(
    "SELECT nombre_archivo, archivo_guardado FROM actividades WHERE id_actividad = ? AND id_curso = ?",
    [idActividad, idCurso]
  );
  const act = filas[0];
  if (!act || !act.archivo_guardado) return res.status(404).json({ error: "Esta actividad no tiene archivo adjunto." });

  const ruta = path.join(CARPETA_RECURSOS, path.basename(act.archivo_guardado));
  if (!fs.existsSync(ruta)) return res.status(404).json({ error: "El archivo ya no está en el servidor." });
  res.download(ruta, act.nombre_archivo || "material-actividad");
});

// PUT /api/aula/:cursoId/actividades/:actividadId (editar actividad)
router.put("/:cursoId/actividades/:actividadId", requiereLogin, subirArchivoApoyoOpcional, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idActividad = idPositivo(req.params.actividadId);
  const titulo = texto(req.body.titulo);
  const descripcion = texto(req.body.descripcion);
  const fecha = texto(req.body.fecha_entrega) || null;

  if (!idCurso || !idActividad) {
    if (req.file) await borrarArchivoSeguro(CARPETA_RECURSOS, req.file.filename);
    return res.status(400).json({ error: "Datos no válidos." });
  }
  if (!titulo || !descripcion) {
    if (req.file) await borrarArchivoSeguro(CARPETA_RECURSOS, req.file.filename);
    return res.status(400).json({ error: "Escribe el título y las instrucciones." });
  }
  if (!(await esTutorDelCurso(idCurso, req.usuario.id))) {
    if (req.file) await borrarArchivoSeguro(CARPETA_RECURSOS, req.file.filename);
    return res.status(403).json({ error: "Solo el maestro puede editar actividades." });
  }

  const [previas] = await pool.execute(
    "SELECT archivo_guardado FROM actividades WHERE id_actividad = ? AND id_curso = ?",
    [idActividad, idCurso]
  );
  if (!previas.length) {
    if (req.file) await borrarArchivoSeguro(CARPETA_RECURSOS, req.file.filename);
    return res.status(404).json({ error: "No encontramos esa actividad." });
  }

  if (req.file) {
    const nombreArchivo = path.basename(req.file.originalname).slice(0, 180);
    await pool.execute(
      `UPDATE actividades
          SET titulo = ?, descripcion = ?, fecha_entrega = ?, nombre_archivo = ?, archivo_guardado = ?
        WHERE id_actividad = ? AND id_curso = ?`,
      [titulo, descripcion, fecha, nombreArchivo, req.file.filename, idActividad, idCurso]
    );
    if (previas[0].archivo_guardado) {
      await borrarArchivoSeguro(CARPETA_RECURSOS, previas[0].archivo_guardado);
    }
  } else {
    await pool.execute(
      `UPDATE actividades
          SET titulo = ?, descripcion = ?, fecha_entrega = ?
        WHERE id_actividad = ? AND id_curso = ?`,
      [titulo, descripcion, fecha, idActividad, idCurso]
    );
  }

  res.json({ mensaje: "Actividad actualizada." });
});

// DELETE /api/aula/:cursoId/actividades/:actividadId (eliminar actividad y sus archivos)
router.delete("/:cursoId/actividades/:actividadId", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idActividad = idPositivo(req.params.actividadId);
  if (!idCurso || !idActividad) return res.status(400).json({ error: "Datos no válidos." });
  if (!(await esTutorDelCurso(idCurso, req.usuario.id)))
    return res.status(403).json({ error: "Solo el maestro puede eliminar actividades." });

  const [filas] = await pool.execute(
    "SELECT archivo_guardado FROM actividades WHERE id_actividad = ? AND id_curso = ?",
    [idActividad, idCurso]
  );
  if (!filas.length) return res.status(404).json({ error: "No encontramos esa actividad." });

  const [entregas] = await pool.execute(
    "SELECT archivo_guardado FROM entregas WHERE id_actividad = ?",
    [idActividad]
  );

  await pool.execute("DELETE FROM actividades WHERE id_actividad = ? AND id_curso = ?", [idActividad, idCurso]);

  if (filas[0].archivo_guardado) {
    await borrarArchivoSeguro(CARPETA_RECURSOS, filas[0].archivo_guardado);
  }
  for (const e of entregas) {
    await borrarArchivoSeguro(CARPETA_ENTREGAS, e.archivo_guardado);
  }

  res.json({ mensaje: "Actividad eliminada." });
});

router.post("/:cursoId/actividades/:actividadId/entrega", requiereLogin, subirArchivo, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idActividad = idPositivo(req.params.actividadId);
  if (!idCurso || !idActividad) return res.status(400).json({ error: "Datos no válidos." });
  if (!req.file) return res.status(400).json({ error: "Adjunta el archivo de tu actividad." });
  const extension = path.extname(req.file.originalname).toLowerCase();
  if (!EXTENSIONES.includes(extension)) {
    fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: "El archivo debe ser PDF, Word, imagen, TXT o ZIP." });
  }

  const acceso = await accesoCurso(idCurso, req.usuario.id);
  if (!acceso || !acceso.inscrito) {
    fs.unlink(req.file.path, () => {});
    return res.status(403).json({ error: "Solo un alumno inscrito puede entregar la actividad." });
  }
  const [actividad] = await pool.execute(
    "SELECT id_actividad FROM actividades WHERE id_actividad = ? AND id_curso = ?",
    [idActividad, idCurso]
  );
  if (!actividad.length) {
    fs.unlink(req.file.path, () => {});
    return res.status(404).json({ error: "No encontramos esa actividad." });
  }

  const comentario = texto(req.body.comentario).slice(0, 1000) || null;
  const nombre = path.basename(req.file.originalname).slice(0, 180);
  const [previa] = await pool.execute(
    "SELECT archivo_guardado FROM entregas WHERE id_actividad = ? AND id_estudiante = ?",
    [idActividad, req.usuario.id]
  );
  if (previa.length) {
    fs.unlink(path.join(CARPETA_ENTREGAS, path.basename(previa[0].archivo_guardado)), () => {});
    await pool.execute(
      `UPDATE entregas
          SET comentario = ?, nombre_archivo = ?, archivo_guardado = ?, fecha_envio = NOW()
        WHERE id_actividad = ? AND id_estudiante = ?`,
      [comentario, nombre, req.file.filename, idActividad, req.usuario.id]
    );
  } else {
    await pool.execute(
      `INSERT INTO entregas (id_actividad, id_estudiante, comentario, nombre_archivo, archivo_guardado)
       VALUES (?, ?, ?, ?, ?)`,
      [idActividad, req.usuario.id, comentario, nombre, req.file.filename]
    );
  }
  res.status(201).json({ mensaje: "Actividad enviada." });
});

router.get("/:cursoId/entregas/:entregaId/archivo", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idEntrega = idPositivo(req.params.entregaId);
  if (!idCurso || !idEntrega) return res.status(400).json({ error: "Datos no válidos." });
  const acceso = await accesoCurso(idCurso, req.usuario.id);
  if (!acceso || !acceso.permitido) return res.status(403).json({ error: "No perteneces a este curso." });

  const [filas] = await pool.execute(
    `SELECT e.nombre_archivo, e.archivo_guardado, e.id_estudiante
       FROM entregas e
       JOIN actividades a ON a.id_actividad = e.id_actividad
      WHERE e.id_entrega = ? AND a.id_curso = ?`,
    [idEntrega, idCurso]
  );
  const entrega = filas[0];
  if (!entrega) return res.status(404).json({ error: "No encontramos ese archivo." });
  if (!acceso.esTutor && Number(entrega.id_estudiante) !== Number(req.usuario.id))
    return res.status(403).json({ error: "No puedes abrir la entrega de otro alumno." });

  const ruta = path.join(CARPETA_ENTREGAS, path.basename(entrega.archivo_guardado));
  if (!fs.existsSync(ruta)) return res.status(404).json({ error: "El archivo ya no está en el servidor." });
  res.download(ruta, entrega.nombre_archivo);
});

router.post("/:cursoId/evaluaciones", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const titulo = texto(req.body.titulo);
  const descripcion = texto(req.body.descripcion) || null;
  const preguntas = preguntasNuevas(req.body.preguntas);
  if (!idCurso) return res.status(400).json({ error: "Curso no válido." });
  if (!titulo) return res.status(400).json({ error: "Escribe el título de la evaluación." });
  if (titulo.length > 150 || (descripcion && descripcion.length > 1000))
    return res.status(400).json({ error: "El texto de la evaluación es demasiado largo." });
  if (!preguntas) return res.status(400).json({ error: "Agrega de 1 a 8 preguntas, cada una con tres opciones y la respuesta correcta." });

  const acceso = await accesoCurso(idCurso, req.usuario.id);
  if (!acceso || !acceso.esTutor) return res.status(403).json({ error: "Solo el maestro puede crear evaluaciones." });
  const leccion = await leccionOpcional(idCurso, req.body.leccionId);
  if (leccion === false) return res.status(400).json({ error: "La clase no pertenece a este curso." });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [resultado] = await conn.execute(
      "INSERT INTO evaluaciones (id_curso, id_leccion, titulo, descripcion) VALUES (?, ?, ?, ?)",
      [idCurso, leccion, titulo, descripcion]
    );
    for (const pregunta of preguntas) {
      await conn.execute(
        `INSERT INTO preguntas_eval (id_evaluacion, enunciado, opcion_a, opcion_b, opcion_c, correcta)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [resultado.insertId, ...pregunta]
      );
    }
    await conn.commit();
    res.status(201).json({ id: resultado.insertId, mensaje: "Evaluación publicada." });
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
});

router.post("/:cursoId/evaluaciones/:evalId/responder", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idEval = idPositivo(req.params.evalId);
  const respuestas = req.body.respuestas && typeof req.body.respuestas === "object" ? req.body.respuestas : null;
  if (!idCurso || !idEval || !respuestas) return res.status(400).json({ error: "Faltan respuestas." });

  const acceso = await accesoCurso(idCurso, req.usuario.id);
  if (!acceso || !acceso.permitido) return res.status(403).json({ error: "No perteneces a este curso." });
  if (acceso.esTutor) return res.status(403).json({ error: "El tutor no puede responder su propia evaluación." });

  const [existe] = await pool.execute(
    "SELECT id_evaluacion FROM evaluaciones WHERE id_evaluacion = ? AND id_curso = ?",
    [idEval, idCurso]
  );
  if (!existe.length) return res.status(404).json({ error: "No encontramos esa evaluación." });

  const [previa] = await pool.execute(
    "SELECT puntaje FROM intentos_eval WHERE id_evaluacion = ? AND id_usuario = ?",
    [idEval, req.usuario.id]
  );
  if (previa.length) return res.json({ puntaje: Number(previa[0].puntaje), ya: true });

  const [preguntas] = await pool.execute(
    "SELECT id_pregunta, correcta FROM preguntas_eval WHERE id_evaluacion = ?",
    [idEval]
  );
  if (!preguntas.length) return res.status(400).json({ error: "Esta evaluación no tiene preguntas." });

  let buenas = 0;
  for (const pregunta of preguntas) {
    const elegida = texto(respuestas[pregunta.id_pregunta] || respuestas[String(pregunta.id_pregunta)]).toLowerCase();
    if (elegida === pregunta.correcta) buenas += 1;
  }
  const puntaje = Math.round((buenas / preguntas.length) * 100);
  await pool.execute(
    "INSERT INTO intentos_eval (id_evaluacion, id_usuario, puntaje) VALUES (?, ?, ?)",
    [idEval, req.usuario.id, puntaje]
  );
  res.json({ puntaje, buenas, total: preguntas.length });
});

router.post("/:cursoId/progreso", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idLeccion = idPositivo(req.body.leccionId);
  if (!idCurso || !idLeccion) return res.status(400).json({ error: "Datos no válidos." });
  const acceso = await accesoCurso(idCurso, req.usuario.id);
  if (!acceso || !acceso.permitido) return res.status(403).json({ error: "No perteneces a este curso." });
  const leccion = await leccionDelCurso(idCurso, idLeccion);
  if (!leccion) return res.status(404).json({ error: "No encontramos esa clase." });
  await pool.execute(
    `INSERT INTO progreso_leccion (id_usuario, id_leccion, completada) VALUES (?, ?, 1)
     ON DUPLICATE KEY UPDATE completada = 1`,
    [req.usuario.id, idLeccion]
  );
  res.json({ mensaje: "Clase marcada como completada." });
});

router.post("/:cursoId/foro", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const titulo = texto(req.body.titulo);
  const contenido = texto(req.body.contenido);
  if (!idCurso) return res.status(400).json({ error: "Curso no válido." });
  if (!titulo || !contenido) return res.status(400).json({ error: "Escribe el título y el mensaje del foro." });
  if (titulo.length > 120 || contenido.length > 2000)
    return res.status(400).json({ error: "El texto del foro es demasiado largo." });
  const acceso = await accesoCurso(idCurso, req.usuario.id);
  if (!acceso || !acceso.permitido) return res.status(403).json({ error: "No perteneces a este curso." });
  await pool.execute(
    "INSERT INTO foro (id_curso, id_autor, titulo, contenido) VALUES (?, ?, ?, ?)",
    [idCurso, req.usuario.id, titulo, contenido]
  );
  res.status(201).json({ mensaje: "Publicado en el foro." });
});

router.put("/:cursoId/nota", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idLeccion = idPositivo(req.body.leccionId);
  const nota = texto(req.body.texto);
  if (!idCurso || !idLeccion) return res.status(400).json({ error: "Datos no válidos." });
  if (nota.length > 2000) return res.status(400).json({ error: "La nota es demasiado larga." });
  const acceso = await accesoCurso(idCurso, req.usuario.id);
  if (!acceso || !acceso.permitido) return res.status(403).json({ error: "No perteneces a este curso." });
  const leccion = await leccionDelCurso(idCurso, idLeccion);
  if (!leccion) return res.status(404).json({ error: "No encontramos esa clase." });
  if (!nota) {
    await pool.execute("DELETE FROM notas_leccion WHERE id_usuario = ? AND id_leccion = ?", [req.usuario.id, idLeccion]);
  } else {
    await pool.execute(
      `INSERT INTO notas_leccion (id_usuario, id_leccion, texto) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE texto = VALUES(texto)`,
      [req.usuario.id, idLeccion, nota]
    );
  }
  res.json({ mensaje: "Nota guardada." });
});

router.post("/:cursoId/evaluacion", requiereLogin, async (req, res) => {
  const idCurso = idPositivo(req.params.cursoId);
  const idLeccion = idPositivo(req.body.leccionId);
  const respuestas = req.body.respuestas && typeof req.body.respuestas === "object" ? req.body.respuestas : null;
  if (!idCurso || !idLeccion || !respuestas) return res.status(400).json({ error: "Faltan respuestas." });
  const acceso = await accesoCurso(idCurso, req.usuario.id);
  if (!acceso || !acceso.permitido) return res.status(403).json({ error: "No perteneces a este curso." });
  const leccion = await leccionDelCurso(idCurso, idLeccion);
  if (!leccion) return res.status(404).json({ error: "No encontramos esa clase." });

  const [previa] = await pool.execute(
    "SELECT puntaje FROM calificaciones WHERE id_usuario = ? AND id_leccion = ?",
    [req.usuario.id, idLeccion]
  );
  if (previa.length) return res.json({ puntaje: previa[0].puntaje, ya: true });

  const [preguntas] = await pool.execute(
    "SELECT id_pregunta, correcta FROM preguntas WHERE id_leccion = ?",
    [idLeccion]
  );
  if (!preguntas.length) return res.status(400).json({ error: "Esta clase no tiene cuestionario." });

  let buenas = 0;
  for (const pregunta of preguntas) {
    const elegida = texto(respuestas[pregunta.id_pregunta] || respuestas[String(pregunta.id_pregunta)]).toLowerCase();
    if (elegida === pregunta.correcta) buenas += 1;
  }
  const puntaje = Math.round((buenas / preguntas.length) * 100);
  await pool.execute(
    "INSERT INTO calificaciones (id_usuario, id_leccion, puntaje) VALUES (?, ?, ?)",
    [req.usuario.id, idLeccion, puntaje]
  );
  if (puntaje >= 60) {
    await pool.execute(
      `INSERT INTO progreso_leccion (id_usuario, id_leccion, completada) VALUES (?, ?, 1)
       ON DUPLICATE KEY UPDATE completada = 1`,
      [req.usuario.id, idLeccion]
    );
  }
  res.json({ puntaje, buenas, total: preguntas.length });
});

module.exports = router;