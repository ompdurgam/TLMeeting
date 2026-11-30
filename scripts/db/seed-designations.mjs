// Loads the designation list (db/seeds/31_master_designations.json) into a database that already has records,
// without touching anything else.   npm run db:seed-designations
// Run npm run db:migrate first. New designations are added and existing ones get the new Hindi name, cadre and order.
// To change the list, edit config/designations.json, regenerate the seed file, then run this again.
import { readFileSync } from "node:fs";
import { checkMark, connect, run } from "./connection.mjs";

run(async () => {
  const rows = JSON.parse(readFileSync("db/seeds/31_master_designations.json", "utf8"));
  const db = await connect();
  await checkMark(db);
  await db.beginTransaction();
  try {
    let added = 0;
    for (const row of rows) {
      const [r] = await db.query(
        "INSERT INTO master_designations SET ? ON DUPLICATE KEY UPDATE name = VALUES(name), name_hi = VALUES(name_hi), cadre = VALUES(cadre), sort_order = VALUES(sort_order)",
        [row],
      );
      if (r.affectedRows === 1) added++;
    }
    await db.query("DELETE FROM master_designations WHERE id NOT IN (?)", [rows.map((r) => r.id)]);
    await db.commit();
    console.log(`✓ master_designations: ${rows.length} in the list, ${added} added`);
  } catch (e) {
    await db.rollback();
    throw e;
  }
  await db.end();
});
