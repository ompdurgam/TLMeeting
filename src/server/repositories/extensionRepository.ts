import "server-only";
import { daysBetween, toDmy, toIso } from "@/lib/dates";
import { execute, select, type Db } from "@/server/db/pool";
import type { ExtensionRequest } from "@/types/portal";

type Row = { id: string; action_point_id: string; title: string; dept_id: string; current_deadline: string; requested_deadline: string; reason: string; previous_count: number; state: ExtensionRequest["state"] };

const map = (r: Row): ExtensionRequest => {
  const current = toDmy(r.current_deadline);
  const requested = toDmy(r.requested_deadline);
  return { id: r.id, ap: r.action_point_id, title: r.title, dept: r.dept_id, current, requested, days: daysBetween(current, requested), reason: r.reason, previous: r.previous_count, state: r.state };
};

export const extensionRepository = {
  async list(office: string, dept?: string) {
    return (await select<Row>(`SELECT * FROM tbl_extension_requests WHERE office_id = ? ${dept ? "AND dept_id = ?" : ""} ORDER BY sort_order, id DESC`, dept ? [office, dept] : [office])).map(map);
  },
  async find(office: string, id: string, db: Db) {
    const [r] = await select<Row>("SELECT * FROM tbl_extension_requests WHERE office_id = ? AND id = ? FOR UPDATE", [office, id], db);
    return r ? map(r) : null;
  },
  async decided(office: string, ap: string, db: Db) {
    const [r] = await select<{ n: number }>("SELECT COUNT(*) AS n FROM tbl_extension_requests WHERE office_id = ? AND action_point_id = ? AND state = 'Approved'", [office, ap], db);
    return Number(r.n);
  },
  async pending(office: string, ap: string, db: Db) {
    return (await select<Row>("SELECT * FROM tbl_extension_requests WHERE office_id = ? AND action_point_id = ? AND state = 'Pending' FOR UPDATE", [office, ap], db)).length > 0;
  },
  async create(office: string, code: string, x: { ap: string; title: string; dept: string; current: string; requested: string; reason: string; previous: number }, db: Db) {
    const [{ n }] = await select<{ n: number }>("SELECT COUNT(*) AS n FROM tbl_extension_requests", [], db);
    const id = `EXT-${code}-${String(500 + Number(n)).padStart(4, "0")}`;
    await execute("INSERT INTO tbl_extension_requests SET ?", [{ id, office_id: office, action_point_id: x.ap, title: x.title, dept_id: x.dept, current_deadline: toIso(x.current), requested_deadline: toIso(x.requested), reason: x.reason, previous_count: x.previous, sort_order: -1 }], db);
    return id;
  },
  async decide(id: string, state: "Approved" | "Rejected", db: Db) {
    await execute("UPDATE tbl_extension_requests SET state = ? WHERE id = ?", [state, id], db);
  },
};
