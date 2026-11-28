import "server-only";
import { execute, fromJson, select } from "@/server/db/pool";
import type { Role } from "@/types/domain";
import type { SavedView } from "@/types/portal";

const findRow = async (key: string) => (await select<{ payload: unknown }>("SELECT payload FROM master_settings WHERE setting_key = ?", [key])).at(0);

export const settingsRepository = {
  async get<T>(key: string): Promise<T> {
    const r = await findRow(key);
    if (!r) throw new Error(`Setting "${key}" is missing. Run npm run db:seed.`);
    return fromJson<T>(r.payload);
  },
  async find<T>(key: string): Promise<T | null> {
    const r = await findRow(key);
    return r ? fromJson<T>(r.payload) : null;
  },
  /** True for exactly one caller per value: used to run a job once a day however many servers there are. */
  async claim(key: string, value: string) {
    await execute("INSERT IGNORE INTO master_settings (setting_key, payload) VALUES (?, '{\"value\":\"\"}')", [key]);
    return (await execute("UPDATE master_settings SET payload = ? WHERE setting_key = ? AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.value')) <> ?", [JSON.stringify({ value }), key, value])).affectedRows === 1;
  },
  async set(key: string, payload: unknown) {
    await execute("REPLACE INTO master_settings (setting_key, payload) VALUES (?, ?)", [key, JSON.stringify(payload)]);
  },
  async views(office: string, role: Role): Promise<Record<string, SavedView>> {
    const rows = await select<{ name: string; payload: unknown }>("SELECT name, payload FROM tbl_saved_views WHERE office_id = ? AND role = ?", [office, role]);
    return Object.fromEntries(rows.map((r) => [r.name, fromJson<SavedView>(r.payload)]));
  },
  async saveView(office: string, role: Role, name: string, view: SavedView) {
    await execute("REPLACE INTO tbl_saved_views (office_id, role, name, payload) VALUES (?)", [[office, role, name, JSON.stringify(view)]]);
  },
};
