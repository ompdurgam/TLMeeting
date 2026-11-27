// Puts a backup into a new, empty database and checks it. It never writes over an existing one.
//   node scripts/db/restore.mjs backups/2026-11-25-20-00-00 tlmeeting_restored
// To use the result, point DB_NAME at it, and UPLOAD_DIR at the restored files, and restart the portal.
import { createReadStream, existsSync, readFileSync } from "node:fs";
import { pipeline } from "node:stream/promises";
import { connect, run } from "./connection.mjs";
import { client, countRows, finished, sha256 } from "./tools.mjs";

run(async () => {
  const [folder, target] = process.argv.slice(2);
  if (!folder || !/^\w+$/.test(target ?? "")) throw new Error("Use: restore.mjs <backup folder> <new database name>");
  if (!existsSync(`${folder}/manifest.json`)) throw new Error(`${folder} is not a finished backup: manifest.json is missing.`);
  const manifest = JSON.parse(readFileSync(`${folder}/manifest.json`, "utf8"));
  if ((await sha256(`${folder}/database.sql`)) !== manifest.sha256) throw new Error("The backup is damaged: database.sql has changed since it was written.");

  const db = await connect({ database: undefined });
  const [[found]] = await db.query("SELECT 1 AS found FROM information_schema.schemata WHERE schema_name = ?", [target]);
  if (!found) await db.query("CREATE DATABASE ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci", [target]);
  else if (Object.keys(await countRows(db, target)).length) throw new Error(`${target} already has tables. Give the name of a new or empty database.`);

  const load = client("client", [target], ["pipe", "inherit", "inherit"]);
  await Promise.all([finished(load, "mysql"), pipeline(createReadStream(`${folder}/database.sql`), load.stdin)]);

  // People may have been working while the backup ran, so a few rows more are expected; missing tables or rows are not
  const now = await countRows(db, target);
  const short = Object.entries(manifest.tables).filter(([t, n]) => !(t in now) || (now[t] < n && !["sessions", "login_attempts"].includes(t)));
  await db.end();
  if (short.length) throw new Error(`Restored, but these tables do not match the backup: ${short.map(([t, n]) => `${t} (${now[t] ?? "missing"} of ${n})`).join(", ")}`);
  console.log(`✓ ${target}: ${Object.keys(now).length} tables match the backup of ${manifest.createdAt} (${manifest.environment}).`);
  if (existsSync(`${folder}/uploads`)) console.log(`  Copy ${folder}/uploads to the folder in UPLOAD_DIR.`);
});
