const jwt = require("jsonwebtoken");
const pool = require("../db");

const COOKIE_NAME = "agenda_token";

function cookieOptions(recordar) {
  const opciones = {
    httpOnly: true,                                   // JavaScript del navegador no puede leerla
    sameSite: "lax",                                  // protección básica contra CSRF
    secure: process.env.NODE_ENV === "production"     // solo HTTPS en producción
  };
  if (recordar) opciones.maxAge = 7 * 24 * 60 * 60 * 1000; // 7 días; si no, dura mientras el navegador esté abierto
  return opciones;
}

function crearSesion(res, usuario, recordar = false) {
  const token = jwt.sign(
    { id: usuario.id_usuario, rol: usuario.rol },
    process.env.JWT_SECRET,
    { expiresIn: recordar ? "7d" : "12h" }
  );
  res.cookie(COOKIE_NAME, token, cookieOptions(recordar));
}

function leerSesion(req) {
  const token = req.cookies[COOKIE_NAME];
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

// Exige haber iniciado sesión
function requiereLogin(req, res, next) {
  const sesion = leerSesion(req);
  if (!sesion) return res.status(401).json({ error: "Debes iniciar sesión." });
  req.usuario = sesion;
  next();
}

async function requiereAdmin(req, res, next) {
  const sesion = leerSesion(req);
  if (!sesion) return res.status(401).json({ error: "Debes iniciar sesión." });
  const [usuarios] = await pool.execute(
    "SELECT rol FROM usuarios WHERE id_usuario = ? AND estado = 'activo'",
    [sesion.id]
  );
  if (!usuarios.length) {
    res.clearCookie(COOKIE_NAME);
    return res.status(401).json({ error: "La sesión ya no es válida." });
  }
  if (usuarios[0].rol !== "admin")
    return res.status(403).json({ error: "Solo un administrador puede realizar esta acción." });
  req.usuario = { ...sesion, rol: "admin" };
  next();
}

module.exports = { COOKIE_NAME, crearSesion, leerSesion, requiereLogin, requiereAdmin };
