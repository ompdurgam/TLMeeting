import { existsSync } from "node:fs";
import mysql from "mysql2/promise";

/** Settings come from .env.local (or the real environment, which wins). */
for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

export function config() {
  const missing = ["DB_HOST", "DB_NAME", "DB_USER"].filter((k) => !process.env[k]);
  if (missing.length) throw new Error(`Missing ${missing.join(", ")}. Copy .env.example to .env.local and fill it in.`);
  return {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME,
    charset: "utf8mb4",
  };
}

/** development, uat or production. The same rule as src/config/environment.ts. */
export function environment() {
  const name = process.env.APP_ENV || ((process.env.APP_URL ?? "").startsWith("https://") ? "production" : "development");
  if (!["development", "uat", "production"].includes(name)) throw new Error("APP_ENV must be development, uat or production");
  return name;
}

/** Strict mode, which XAMPP turns off: wrong values are refused instead of being cut or changed. */
const SQL_MODE = "STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION";

export async function connect(extra = {}) {
  const db = await mysql.createConnection({ ...config(), ...extra });
  await db.query(`SET SESSION sql_mode = '${SQL_MODE}'`);
  return db;
}

/** Which environment a database was set up for, or null. */
export async function markOf(db) {
  const [[table]] = await db.query("SELECT 1 AS found FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'master_settings'");
  if (!table) return null;
  const [[row]] = await db.query("SELECT payload FROM master_settings WHERE setting_key = 'environment'");
  if (!row) return null;
  return (typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload).name;
}

/** Refuses a database that was set up for another environment. */
export async function checkMark(db) {
  const mark = await markOf(db);
  if (mark && mark !== environment()) throw new Error(`This database belongs to ${mark}, but APP_ENV is ${environment()}. Check DB_NAME.`);
  return mark;
}

/** For commands that load samples or set test passwords. Both the settings and the database are asked. */
export async function notProduction(db, what) {
  if (environment() === "production" || (await markOf(db)) === "production") throw new Error(`${what} is not allowed in production.`);
  await checkMark(db);
}

/** Runs a script and reports failures in one line. */
export function run(main) {
  main().catch((e) => {
    console.error(`✖ ${e.code === "ECONNREFUSED" ? "MySQL is not running. Start MySQL in the XAMPP Control Panel and try again." : e.message}`);
    process.exit(1);
  });
}
