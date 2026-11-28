import "server-only";
import { execute, select, type Db } from "@/server/db/pool";
import { settingsRepository } from "./settingsRepository";
import type { MessageTemplate, OfficeRow, PortalUser, TimeLimit } from "@/types/portal";

export const adminRepository = {
  /** Prototype: the account shown for the department and admin roles. Real sign-in will replace this. */
  async demoUser(role: "dept" | "admin") {
    const ids = await settingsRepository.get<Record<string, string>>("demoIdentities");
    const [u] = await select<{ name: string; designation: string; dept: string | null }>("SELECT name, designation, dept_id AS dept FROM master_portal_users WHERE parichay = ?", [ids[role]]);
    if (!u) throw new Error(`No portal user for the ${role} role. Run npm run db:seed.`);
    return u;
  },
  async users(): Promise<PortalUser[]> {
    const rows = await select<Omit<PortalUser, "active" | "scope"> & { active: number; scope: string | null }>("SELECT parichay, name, designation, role, dept_id AS dept, scope, last_sign_in AS last, active FROM master_portal_users ORDER BY sort_order");
    return rows.map((r) => ({ ...r, scope: r.scope ?? undefined, active: !!r.active }));
  },
  async setUserActive(parichay: string, active: boolean) {
    return (await execute("UPDATE master_portal_users SET active = ? WHERE parichay = ?", [active, parichay])).affectedRows;
  },
  async templates(): Promise<MessageTemplate[]> {
    return select("SELECT id, name, channel, status, body FROM master_message_templates ORDER BY sort_order");
  },
  async saveTemplate(id: string, body: string, status: string) {
    return (await execute("UPDATE master_message_templates SET body = ?, status = ? WHERE id = ?", [body, status, id])).affectedRows;
  },
  async template(id: string): Promise<MessageTemplate | null> {
    return (await select<MessageTemplate>("SELECT id, name, channel, status, body FROM master_message_templates WHERE id = ?", [id]))[0] ?? null;
  },
  async limits(): Promise<TimeLimit[]> {
    return select("SELECT source, days, reminders, escalate_after AS escalateAfter FROM master_time_limits ORDER BY sort_order");
  },
  async saveLimits(limits: { source: string; days: number }[], db: Db) {
    for (const l of limits) await execute("UPDATE master_time_limits SET days = ? WHERE source = ?", [l.days, l.source], db);
  },
  async activeSessions() {
    return Number((await select<{ n: number }>("SELECT COUNT(*) AS n FROM tbl_sessions WHERE expires_at > UTC_TIMESTAMP()"))[0].n);
  },
  async queuedMessages() {
    return Number((await select<{ n: number }>("SELECT COUNT(*) AS n FROM tbl_outbox WHERE status = 'Queued'"))[0].n);
  },
  async authorisations(): Promise<OfficeRow[]> {
    const rows = await select<Omit<OfficeRow, "key" | "departments"> & { id: number }>("SELECT id, designation, officer, level, jurisdiction, reports_to AS reportsTo FROM tbl_chair_authorisations ORDER BY id");
    return rows.map(({ id, ...r }) => ({ ...r, key: `new-${id}`, departments: null }));
  },
  async authorise(a: Omit<OfficeRow, "key" | "departments">) {
    await execute("INSERT INTO tbl_chair_authorisations (designation, officer, level, jurisdiction, reports_to) VALUES (?)", [[a.designation, a.officer, a.level, a.jurisdiction, a.reportsTo]]);
  },
};
