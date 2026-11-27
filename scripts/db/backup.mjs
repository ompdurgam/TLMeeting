// Copies the database and uploaded files into BACKUP_DIR (backups/ by default).   node scripts/db/backup.mjs
// BACKUP_KEEP_DAYS deletes older backups, always keeping the newest seven.
import { cpSync, createWriteStream, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { pipeline } from "node:stream/promises";
import { config, connect, environment, run } from "./connection.mjs";
import { client, countRows, finished, sha256 } from "./tools.mjs";

const NAME = /^\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}$/;
const KEEP_AT_LEAST = 7;

run(async () => {
  const { database } = config();
  const root = process.env.BACKUP_DIR || "backups";
  const name = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 19);
  // Finished backups only ever appear under their final name
  const folder = `${root}/${name}`;
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  try {
    const db = await connect();
    const tables = await countRows(db, database);
    await db.end();
    const file = `${folder}/database.sql`;
    const dump = client("dump", ["--single-transaction", "--routines", "--no-tablespaces", database], ["ignore", "pipe", "inherit"]);
    await Promise.all([finished(dump, "mysqldump"), pipeline(dump.stdout, createWriteStream(file, { mode: 0o600 }))]);
    const uploads = process.env.UPLOAD_DIR || ".uploads";
    if (existsSync(uploads)) cpSync(uploads, `${folder}/uploads`, { recursive: true });
    // Written last: a folder without it is an unfinished backup, and restore refuses it
    writeFileSync(`${folder}/manifest.json`, JSON.stringify({ environment: environment(), database, createdAt: new Date().toISOString(), sha256: await sha256(file), tables }, null, 2), { mode: 0o600 });
    console.log(`✓ ${folder} (${Math.round(statSync(file).size / 1024)} KB). Keep a copy on another machine.`);
  } catch (e) {
    rmSync(folder, { recursive: true, force: true });
    throw e;
  }

  const days = Number(process.env.BACKUP_KEEP_DAYS || 0);
  if (days > 0) {
    const limit = Date.now() - days * 86_400_000;
    const all = readdirSync(root).filter((f) => NAME.test(f)).sort();
    for (const f of all.slice(0, -KEEP_AT_LEAST)) if (statSync(`${root}/${f}`).mtimeMs < limit) rmSync(`${root}/${f}`, { recursive: true });
  }
});
