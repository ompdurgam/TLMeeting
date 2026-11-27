import "server-only";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { demoResetAllowed } from "@/config/env";
import type { Context } from "@/server/http/context";
import { execute, select, transaction } from "@/server/db/pool";
import { ForbiddenError } from "@/server/http/errors";

type Row = Record<string, unknown>;
// Offices and departments are set-up, not demo activity, so they stay
const KEEP = new Set(["offices", "departments", "portal_users", "user_assignments"]);
const GLOBAL = new Set(["settings", "message_templates", "time_limits"]);

/** Puts one office's records back to the samples. The State office also resets the Admin data. */
export async function resetOffice(ctx: Context) {
  const office = ctx.office.id;
  if (!demoResetAllowed(ctx.role)) throw new ForbiddenError("Resetting demo data is turned off here.");
  const dir = join(process.cwd(), "db", "seeds");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort();
  const seeds = await Promise.all(files.map(async (f) => ({ table: f.replace(/^\d+_|\.json$/g, ""), rows: JSON.parse(await readFile(join(dir, f), "utf8")) as Row[] })));
  const own = new Set((seeds.find((s) => s.table === "action_points")?.rows ?? []).filter((r) => r.office_id === office).map((r) => r.id));

  await transaction(async (db) => {
    const scoped = await select<{ t: string }>("SELECT table_name AS t FROM information_schema.columns WHERE table_schema = DATABASE() AND column_name = 'office_id'", [], db);
    const tables = scoped.map((x) => x.t).filter((t) => !KEEP.has(t));
    // Children before parents
    const order = ["attachments", "extension_requests", "agenda_items", "meeting_departments", ...tables.filter((t) => !["attachments", "meetings", "action_points", "extension_requests", "agenda_items", "meeting_departments"].includes(t)), "meetings", "action_points"];
    for (const t of order) await execute("DELETE FROM ?? WHERE office_id = ?", [t, office], db);
    if (office === "cs") for (const t of [...GLOBAL, "chair_authorisations"]) await execute(t === "settings" ? "DELETE FROM ?? WHERE setting_key <> 'environment'" : "DELETE FROM ??", [t], db);

    // Ending a meeting moves the office on; its numbers go back with the meetings
    const setup = seeds.find((s) => s.table === "offices")?.rows.find((r) => r.id === office);
    if (setup) await execute("UPDATE offices SET next_meeting_no = ?, last_meeting_no = ? WHERE id = ?", [setup.next_meeting_no, setup.last_meeting_no, office], db);
    for (const { table, rows } of seeds) {
      if (KEEP.has(table) || (GLOBAL.has(table) && office !== "cs")) continue;
      for (const row of rows) {
        if (table === "department_items" ? !own.has(row.action_point_id) : "office_id" in row && row.office_id !== office) continue;
        const keys = Object.keys(row);
        await execute("INSERT INTO ?? (??) VALUES (?)", [table, keys, keys.map((k) => (k === "payload" || (row[k] !== null && typeof row[k] === "object") ? JSON.stringify(row[k]) : row[k]))], db);
      }
    }
  });
}
