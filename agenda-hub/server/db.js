const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  // "localhost" puede resolverse a IPv6 (::1) en Windows y dar ETIMEDOUT con XAMPP/MySQL (solo IPv4).
  host: !process.env.DB_HOST || process.env.DB_HOST === "localhost" ? "127.0.0.1" : process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "agenda_hub",
  connectTimeout: 5000, // falla rápido (5 s) si MySQL no responde
  waitForConnections: true,
  connectionLimit: 10,
  charset: "utf8mb4",
  dateStrings: true // fechas y horas como texto, sin conversiones de zona horaria
});

module.exports = pool;
