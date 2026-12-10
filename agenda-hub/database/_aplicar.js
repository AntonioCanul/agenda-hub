require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const fs = require("fs");
const mysql = require("mysql2/promise");

(async () => {
  const c = await mysql.createConnection({
    host: !process.env.DB_HOST || process.env.DB_HOST === "localhost" ? "127.0.0.1" : process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "agenda_hub",
    multipleStatements: true
  });
  for (const archivo of ["aula.sql", "actividades.sql"]) {
    await c.query(fs.readFileSync(require("path").join(__dirname, archivo), "utf8"));
  }
  const [rows] = await c.query("SELECT id_curso, titulo FROM cursos ORDER BY id_curso");
  console.log(JSON.stringify(rows));
  await c.end();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
