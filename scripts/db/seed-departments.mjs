// Loads the department names (db/seeds/30_master_department_names.json) and the office's departments
// (db/seeds/03_master_departments.json) into a database that already has records,
// without touching anything else.   npm run db:seed-departments
// New departments are added; existing ones get the new name, Hindi name, short name and order.
// Old departments that are not in the list are removed when nothing points at them, and listed otherwise.
import { readFileSync } from "node:fs";
import { checkMark, connect, run } from "./connection.mjs";

run(async () => {
  const rows = JSON.parse(readFileSync("db/seeds/03_master_departments.json", "utf8"));
  const db = await connect();
  await checkMark(db);
  const [[office]] = await db.query("SELECT id FROM master_offices WHERE id = ?", [rows[0].office_id]);
  if (!office) throw new Error(`Office "${rows[0].office_id}" does not exist. Run npm run db:setup first.`);

  await db.beginTransaction();
  try {
    // The plain list of names (run npm run db:migrate first, so the table exists)
    const names = JSON.parse(readFileSync("db/seeds/30_master_department_names.json", "utf8"));
    for (const n of names) await db.query("INSERT INTO master_department_names SET ? ON DUPLICATE KEY UPDATE name = VALUES(name)", [n]);
    await db.query("DELETE FROM master_department_names WHERE id NOT IN (?)", [names.map((n) => n.id)]);
    console.log(`✓ master_department_names: ${names.length}`);

    let added = 0;
    for (const row of rows) {
      const values = { ...row, ageing: JSON.stringify(row.ageing) };
      const [r] = await db.query(
        "INSERT INTO master_departments SET ? ON DUPLICATE KEY UPDATE name = VALUES(name), name_hi = VALUES(name_hi), short_name = VALUES(short_name), color_key = VALUES(color_key), sort_order = VALUES(sort_order)",
        [values],
      );
      if (r.affectedRows === 1) added++;
    }

    const ids = rows.map((r) => r.id);
    const [old] = await db.query("SELECT id, name FROM master_departments WHERE office_id = ? AND id NOT IN (?)", [rows[0].office_id, ids]);
    // Every table with a dept_id column, so a table added later is checked too
    const [tables] = await db.query("SELECT table_name AS t FROM information_schema.columns WHERE table_schema = DATABASE() AND column_name = 'dept_id'");
    const kept = [];
    for (const d of old) {
      let used = false;
      for (const { t } of tables) {
        const [[{ n }]] = await db.query("SELECT COUNT(*) AS n FROM ?? WHERE dept_id = ?", [t, d.id]);
        if (n) { used = true; break; }
      }
      if (used) kept.push(d);
      else await db.query("DELETE FROM master_departments WHERE id = ?", [d.id]);
    }
    await db.commit();

    console.log(`✓ master_departments: ${rows.length} in the list, ${added} added, ${rows.length - added} updated, ${old.length - kept.length} old removed`);
    if (kept.length) console.log(`! Still in use, so kept: ${kept.map((d) => `${d.id} (${d.name})`).join(", ")}. Move their records to a new department, then run this again.`);
  } catch (e) {
    await db.rollback();
    throw e;
  }
  await db.end();
});
