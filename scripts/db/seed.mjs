// Loads the sample data from db/seeds. Refuses to overwrite existing records unless --reset is given.
import { readdirSync, readFileSync } from "node:fs";
import { connect, notProduction, run } from "./connection.mjs";

run(async () => {
  const reset = process.argv.includes("--reset");
  const db = await connect();
  await notProduction(db, "Loading sample data");
  const [[{ n }]] = await db.query("SELECT COUNT(*) AS n FROM master_offices");
  if (n && !reset) {
    console.log("Sample data is already loaded. Use npm run db:reset to replace ALL records with the samples.");
    return db.end();
  }
  const files = readdirSync("db/seeds").filter((f) => f.endsWith(".json")).sort();
  await db.query("SET FOREIGN_KEY_CHECKS = 0");
  await db.beginTransaction();
  try {
    const [[{ accounts }]] = await db.query("SELECT COUNT(*) AS accounts FROM master_portal_users WHERE password_hash IS NOT NULL");
    // Accounts people sign in with outlive a reset of the records
    const keep = new Set(accounts ? ["master_portal_users", "master_user_assignments", "tbl_sessions", "tbl_login_attempts"] : []);
    if (reset) {
      const [tables] = await db.query("SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name <> 'schema_migrations'");
      for (const { t } of tables) if (!keep.has(t)) await db.query(t === "master_settings" ? "DELETE FROM ?? WHERE setting_key <> 'environment'" : "DELETE FROM ??", [t]);
    }
    for (const file of files) {
      const table = file.replace(/^\d+_|\.json$/g, "");
      if (keep.has(table)) continue;
      const rows = JSON.parse(readFileSync(`db/seeds/${file}`, "utf8"));
      for (const row of rows) {
        const keys = Object.keys(row);
        const values = keys.map((k) => (k === "payload" || (row[k] !== null && typeof row[k] === "object") ? JSON.stringify(row[k]) : row[k]));
        await db.query("INSERT INTO ?? (??) VALUES (?)", [table, keys, values]);
      }
      console.log(`✓ ${table} (${rows.length})`);
    }
    // Accounts that were kept must not point at offices that are gone
    await db.query("DELETE FROM master_user_assignments WHERE office_id NOT IN (SELECT id FROM master_offices)");
    await db.commit();
  } catch (e) {
    await db.rollback();
    throw e;
  }
  await db.query("SET FOREIGN_KEY_CHECKS = 1");
  await db.end();
});
