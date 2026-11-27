// The MySQL command-line programs, used by backup and restore.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, existsSync } from "node:fs";
import { pipeline } from "node:stream/promises";
import { config } from "./connection.mjs";

/** MYSQL_BIN, then XAMPP, then the PATH. MariaDB has its own names for the same programs. */
function find(names) {
  const folders = [process.env.MYSQL_BIN, "C:/xampp/mysql/bin"].filter(Boolean);
  for (const folder of folders) for (const n of names) for (const ext of [".exe", ""]) if (existsSync(`${folder}/${n}${ext}`)) return `${folder}/${n}${ext}`;
  for (const n of names) if (!spawnSync(n, ["--version"]).error) return n;
  throw new Error(`${names[0]} was not found. Install the MySQL client, or set MYSQL_BIN to its folder.`);
}

/** Starts a program against the configured server. The password goes through the environment, so it is not visible in the list of running programs. */
export function client(kind, args, stdio) {
  const c = config();
  const exe = find(kind === "dump" ? ["mysqldump", "mariadb-dump"] : ["mysql", "mariadb"]);
  return spawn(exe, [`--host=${c.host}`, `--port=${c.port}`, `--user=${c.user}`, "--default-character-set=utf8mb4", ...args], { env: { ...process.env, MYSQL_PWD: c.password }, stdio });
}

export const finished = (child, name) =>
  new Promise((done, fail) => {
    child.on("error", fail);
    child.on("close", (code) => (code ? fail(new Error(`${name} stopped with code ${code}`)) : done()));
  });

export async function sha256(file) {
  const hash = createHash("sha256");
  await pipeline(createReadStream(file), hash);
  return hash.digest("hex");
}

/** Rows in every table, to prove that a restore is complete. */
export async function countRows(db, database) {
  const [tables] = await db.query("SELECT table_name AS t FROM information_schema.tables WHERE table_schema = ? AND table_type = 'BASE TABLE' ORDER BY table_name", [database]);
  const counts = {};
  for (const { t } of tables) counts[t] = Number((await db.query("SELECT COUNT(*) AS n FROM ??.??", [database, t]))[0][0].n);
  return counts;
}
