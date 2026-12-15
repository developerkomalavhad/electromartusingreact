const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

function getDatabaseConfig(env = process.env) {
  const requiredVariables = [
    "MYSQL_USER",
    "MYSQL_PASSWORD",
    "MYSQL_DATABASE",
  ];
  const missingVariables = requiredVariables.filter(
    (name) => typeof env[name] !== "string" || env[name].trim() === ""
  );

  if (missingVariables.length > 0) {
    throw new Error(
      `Missing required MySQL configuration: ${missingVariables.join(", ")}`
    );
  }

  return {
    host: env.MYSQL_HOST || "127.0.0.1",
    port: Number(env.MYSQL_PORT || 3306),
    user: env.MYSQL_USER,
    password: env.MYSQL_PASSWORD,
    database: env.MYSQL_DATABASE,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    decimalNumbers: true,
  };
}

const pool = mysql.createPool(getDatabaseConfig());

async function initializeDatabase() {
  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  const statements = schema
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);

  for (const statement of statements) {
    await pool.query(statement);
  }
}

module.exports = { pool, initializeDatabase, getDatabaseConfig };
