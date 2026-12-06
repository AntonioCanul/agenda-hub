const routerSeguro = require("../middleware/routerSeguro");
const pool = require("../db");
const { requiereAdmin } = require("../middleware/auth");

const router = routerSeguro();

router.get("/usuarios", requiereAdmin, async (req, res) => {
  const [usuarios] = await pool.execute(
    `SELECT u.id_usuario AS id, u.nombre, u.apellido, u.email, u.rol, u.estado,
            u.fecha_registro, tp.estado_solicitud
       FROM usuarios u
       LEFT JOIN tutores_perfiles tp ON tp.id_usuario = u.id_usuario
      ORDER BY u.fecha_registro DESC, u.id_usuario DESC`
  );
  res.json({ usuarios });
});

module.exports = router;
