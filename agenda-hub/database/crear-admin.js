require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const bcrypt = require("bcryptjs");
const mysql = require("mysql2/promise");

const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "";
const nombre = (process.env.ADMIN_NAME || "Administrador").trim();
const apellido = (process.env.ADMIN_LASTNAME || "Agenda Hub").trim();

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Define ADMIN_EMAIL con un correo válido.");
  process.exit(1);
}
if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
  console.error("ADMIN_PASSWORD debe tener al menos 12 caracteres y no superar 72 bytes.");
  process.exit(1);
}
if (!nombre || !apellido || nombre.length > 100 || apellido.length > 100) {
  console.error("ADMIN_NAME y ADMIN_LASTNAME deben tener entre 1 y 100 caracteres.");
  process.exit(1);
}

(async () => {
  const connection = await mysql.createConnection({
    host: !process.env.DB_HOST || process.env.DB_HOST === "localhost" ? "127.0.0.1" : process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "agenda_hub"
  });

  try {
    const hash = await bcrypt.hash(password, 10);
    const [existentes] = await connection.execute(
      "SELECT id_usuario FROM usuarios WHERE email = ?",
      [email]
    );
    if (existentes.length) {
      await connection.execute(
        `UPDATE usuarios
            SET nombre = ?, apellido = ?, password_hash = ?, rol = 'admin', estado = 'activo'
          WHERE id_usuario = ?`,
        [nombre, apellido, hash, existentes[0].id_usuario]
      );
    } else {
      await connection.execute(
        `INSERT INTO usuarios (nombre, apellido, email, password_hash, rol, estado)
         VALUES (?, ?, ?, ?, 'admin', 'activo')`,
        [nombre, apellido, email, hash]
      );
    }
    console.log(`Cuenta administradora lista para ${email}.`);
  } finally {
    await connection.end();
  }
})().catch((error) => {
  console.error(`No se pudo crear la cuenta administradora: ${error.message}`);
  process.exitCode = 1;
});
