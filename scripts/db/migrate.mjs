// Creates the database if needed, applies every migration in db/migrations that has not run yet,
// and marks the database with APP_ENV so no other environment can use it.
import { readdirSync, readFileSync } from "node:fs";
import { checkMark, config, connect, environment, run } from "./connection.mjs";

run(async () => {
  const { database } = config();
  if (!/^\w+$/.test(database)) throw new Error("DB_NAME may contain only letters, numbers and underscores");
  const root = await connect({ database: undefined });
  const [[found]] = await root.query("SELECT 1 AS found FROM information_schema.schemata WHERE schema_name = ?", [database]);
  // A production user has rights on its own database only, and it exists already
  if (!found) await root.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await root.end();

  const db = await connect({ multipleStatements: true });
  // Two servers starting together must not run the same migration
  const [[{ locked }]] = await db.query("SELECT GET_LOCK(?, 60) AS locked", [`migrate:${database}`]);
  if (!locked) throw new Error("Another migration is running. Try again when it has finished.");
  await checkMark(db);
  await db.query("CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(120) PRIMARY KEY, applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)");
  const [rows] = await db.query("SELECT name FROM schema_migrations");
  const done = new Set(rows.map((r) => r.name));
  for (const file of readdirSync("db/migrations").filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(file)) continue;
    await db.query(readFileSync(`db/migrations/${file}`, "utf8"));
    await db.query("INSERT INTO schema_migrations (name) VALUES (?)", [file]);
    console.log(`✓ ${file}`);
  }
  if (process.env.APP_ENV || environment() === "production") await db.query("INSERT IGNORE INTO master_settings (setting_key, payload) VALUES ('environment', ?)", [JSON.stringify({ name: environment() })]);
  console.log("Database is up to date");
  await db.end();
});
