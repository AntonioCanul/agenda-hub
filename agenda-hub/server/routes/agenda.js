const routerSeguro = require("../middleware/routerSeguro");
const pool = require("../db");
const { requiereLogin } = require("../middleware/auth");

const router = routerSeguro();

// GET /api/agenda
// Eventos con fecha de los cursos del usuario (como alumno inscrito o como maestro):
// inicio de cada curso y fecha de entrega de cada actividad.
router.get("/", requiereLogin, async (req, res) => {
  const id = req.usuario.id;

  const [actividades] = await pool.execute(
    `SELECT a.id_actividad AS id, a.titulo, a.fecha_entrega AS fecha,
            c.id_curso, c.titulo AS curso,
            (c.id_tutor = ?) AS es_mio,
            (SELECT COUNT(*) FROM entregas e
              WHERE e.id_actividad = a.id_actividad AND e.id_estudiante = ?) AS entregada,
            (SELECT COUNT(*) FROM entregas e
              WHERE e.id_actividad = a.id_actividad) AS total_entregas
       FROM actividades a
       JOIN cursos c ON c.id_curso = a.id_curso
      WHERE a.fecha_entrega IS NOT NULL
        AND c.estado = 'publicado'
        AND (c.id_tutor = ? OR EXISTS (
          SELECT 1 FROM inscripciones i
           WHERE i.id_curso = c.id_curso AND i.id_estudiante = ? AND i.estado = 'activa'
        ))
      ORDER BY a.fecha_entrega, a.titulo
      LIMIT 200`,
    [id, id, id, id]
  );

  const [cursos] = await pool.execute(
    `SELECT c.id_curso, c.titulo AS curso, c.fecha_inicio AS fecha,
            (c.id_tutor = ?) AS es_mio
       FROM cursos c
      WHERE c.fecha_inicio IS NOT NULL
        AND c.estado = 'publicado'
        AND (c.id_tutor = ? OR EXISTS (
          SELECT 1 FROM inscripciones i
           WHERE i.id_curso = c.id_curso AND i.id_estudiante = ? AND i.estado = 'activa'
        ))
      ORDER BY c.fecha_inicio, c.titulo
      LIMIT 100`,
    [id, id, id]
  );

  const eventos = [
    ...cursos.map((c) => ({
      tipo: "curso",
      id: c.id_curso,
      titulo: "Inicio del curso",
      curso: c.curso,
      id_curso: c.id_curso,
      fecha: c.fecha,
      es_mio: Number(c.es_mio) === 1
    })),
    ...actividades.map((a) => ({
      tipo: "actividad",
      id: a.id,
      titulo: a.titulo,
      curso: a.curso,
      id_curso: a.id_curso,
      fecha: a.fecha,
      es_mio: Number(a.es_mio) === 1,
      entregada: Number(a.entregada) > 0,
      total_entregas: Number(a.total_entregas) || 0
    }))
  ].sort((x, y) => (x.fecha < y.fecha ? -1 : x.fecha > y.fecha ? 1 : 0));

  res.json({ eventos });
});

module.exports = router;
