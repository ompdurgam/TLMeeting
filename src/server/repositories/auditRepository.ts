import "server-only";
import { execute, select, type Db } from "@/server/db/pool";
import type { AuditEntry } from "@/types/portal";

type Row = { happened_at: string; who: string; what: string; target: string; before_value: string | null; after_value: string | null; note: string | null; ip: string | null };
const map = (r: Row): AuditEntry => ({ at: r.happened_at, who: r.who, what: r.what, target: r.target, before: r.before_value ?? undefined, after: r.after_value ?? undefined, note: r.note ?? undefined, ip: r.ip ?? undefined });

export const auditRepository = {
  async list(office: string, opts: { samples: boolean; limit?: number }): Promise<AuditEntry[]> {
    return (await select<Row>(`SELECT * FROM tbl_audit_log WHERE office_id = ? ${opts.samples ? "" : "AND is_sample = FALSE"} ORDER BY id DESC LIMIT ?`, [office, opts.limit ?? 200])).map(map);
  },
  /** Entries about one department's action points. */
  async forDepartment(office: string, dept: string): Promise<AuditEntry[]> {
    return (await select<Row>("SELECT l.* FROM tbl_audit_log l JOIN tbl_action_points a ON a.id = l.target WHERE l.office_id = ? AND a.dept_id = ? AND l.is_sample = FALSE ORDER BY l.id DESC LIMIT 200", [office, dept])).map(map);
  },
  async add(office: string, e: AuditEntry, db?: Db) {
    await execute("INSERT INTO tbl_audit_log SET ?", [{ office_id: office, happened_at: e.at, who: e.who, what: e.what.slice(0, 255), target: e.target, before_value: e.before?.slice(0, 255) ?? null, after_value: e.after?.slice(0, 255) ?? null, note: e.note ?? null, ip: e.ip ?? null }], db);
  },
};
