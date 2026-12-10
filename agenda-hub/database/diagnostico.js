// Colócalo en la carpeta database/ y ejecútalo con:  node database/diagnostico.js
// Revisa paso a paso lo mismo que hace POST /api/auth/login y te dice dónde falla.
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const bcrypt = require("bcryptjs");
const mysql = require("mysql2/promise");

const ok = (m) => console.log("  [OK]   " + m);
const fallo = (m) => console.log("  [FALLA] " + m);

(async () => {
  const cfg = {
    host: !process.env.DB_HOST || process.env.DB_HOST === "localhost" ? "127.0.0.1" : process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "agenda_hub",
    connectTimeout: 5000
  };
  console.log(`\n1) Conexión a MySQL (${cfg.user}@${cfg.host}:${cfg.port}, base "${cfg.database}", contraseña ${cfg.password ? "definida" : "VACÍA"})`);

  let c;
  try {
    c = await mysql.createConnection(cfg);
    ok("Conectó correctamente.");
  } catch (e) {
    fallo(`${e.code || ""} ${e.message}`);
    if (e.code === "ER_ACCESS_DENIED_ERROR") console.log("  -> Usuario/contraseña de DB_USER / DB_PASSWORD en .env no coinciden con MySQL.");
    if (e.code === "ER_BAD_DB_ERROR") console.log(`  -> La base "${cfg.database}" no existe. Impórtala (database/agenda_hub.sql) desde phpMyAdmin.`);
    if (e.code === "ECONNREFUSED" || e.code === "ETIMEDOUT") console.log("  -> MySQL no está aceptando conexiones en ese host/puerto.");
    return;
  }

  try {
    console.log("\n2) Tabla y columnas de 'usuarios'");
    const [cols] = await c.query("SHOW COLUMNS FROM usuarios");
    const nombres = cols.map((x) => x.Field);
    ok("Columnas: " + nombres.join(", "));
    for (const need of ["id_usuario", "nombre", "apellido", "email", "password_hash", "rol", "estado"])
      if (!nombres.includes(need)) fallo(`Falta la columna '${need}'`);
  } catch (e) {
    fallo(`${e.code || ""} ${e.message}`);
    if (e.code === "ER_NO_SUCH_TABLE") console.log("  -> La tabla no existe: importa database/agenda_hub.sql en la base correcta.");
    await c.end();
    return;
  }

  console.log("\n3) Usuarios registrados");
  const [us] = await c.query("SELECT id_usuario, email, rol, estado, LENGTH(password_hash) AS len_hash FROM usuarios ORDER BY id_usuario");
  if (!us.length) fallo("La tabla está vacía. Ejecuta: node database/crear-admin.js");
  else console.table(us);

  console.log("\n4) Cuenta administradora del .env");
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const pass = process.env.ADMIN_PASSWORD || "";
  const [adm] = await c.execute("SELECT password_hash, rol, estado FROM usuarios WHERE email = ?", [email]);
  if (!adm.length) fallo(`No existe ${email}. Ejecuta: node database/crear-admin.js`);
  else {
    ok(`Existe (rol=${adm[0].rol}, estado=${adm[0].estado}).`);
    const coincide = await bcrypt.compare(pass, adm[0].password_hash);
    coincide ? ok("La contraseña del .env COINCIDE con el hash guardado.")
             : fallo("La contraseña del .env NO coincide. Ejecuta: node database/crear-admin.js (la restablece).");
  }
  await c.end();
  console.log("\nListo.\n");
})();
