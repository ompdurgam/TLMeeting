import "server-only";
import { daysBetween, toDmy, toIso } from "@/lib/dates";
import { execute, select, selectOne, type Db } from "@/server/db/pool";
import type { ActionPoint, ActionStatus, Priority, SourceType, Stage } from "@/types/domain";
import type { DepartmentItem, PortalActionPoint } from "@/types/portal";

type Row = {
  id: string; office_id: string; dept_id: string; title: string; officer_name: string; officer_designation: string; deadline: string; status: ActionStatus; stage: Stage; priority: Priority;
  escalation: ActionPoint["escalation"]; meeting_no: number; meeting_date: string; file_no: string; source: SourceType; updated_on: string; last_instruction: string; chair_level: number;
};
type ItemRow = Row & { agenda_no: number; instruction: string; clip: string; remark: string | null; reported: number; update_status: ActionStatus | null; update_remark: string | null };
export type ActionPointPatch = { status?: ActionStatus; stage?: Stage; deadline?: string; officer?: string; escalation?: number };

const map = (today: string) => (r: Row): PortalActionPoint => {
  const deadline = toDmy(r.deadline);
  return {
    id: r.id,
    title: r.title,
    dept: r.dept_id,
    officer: { name: r.officer_name, designation: r.officer_designation, dept: r.dept_id },
    deadline,
    daysLeft: daysBetween(today, deadline),
    status: r.status,
    stage: r.stage,
    priority: r.priority,
    escalation: r.escalation,
    meeting: `#${r.meeting_no} · ${toDmy(r.meeting_date)}`,
    fileNo: r.file_no,
    source: r.source,
    updated: toDmy(r.updated_on),
    lastInstruction: r.last_instruction,
    chairLevel: !!r.chair_level,
  };
};

export const actionPointRepository = {
  async list(office: string, today: string, dept?: string) {
    const rows = await select<Row>(`SELECT * FROM tbl_action_points WHERE office_id = ? ${dept ? "AND dept_id = ?" : ""} ORDER BY sort_order`, dept ? [office, dept] : [office]);
    return rows.map(map(today));
  },
  async find(id: string, today: string, db?: Db) {
    const r = await selectOne<Row>("SELECT * FROM tbl_action_points WHERE id = ?", [id], db);
    return r ? { ...map(today)(r), officeId: r.office_id } : null;
  },
  /** A new action point, numbered after the office's last one. It is also put on the department's list for the next meeting. */
  async create(a: { office: string; code: string; dept: string; title: string; officer: string; designation: string; deadline: string; priority: Priority; meetingNo: number; meetingDate: string; today: string; instruction: string }, db: Db) {
    const year = a.today.slice(6);
    const prefix = a.code === "TL" ? `AP-${year}-` : `AP-${a.code}-`;
    const [{ n }] = await select<{ n: number | null }>("SELECT MAX(CAST(SUBSTRING(id, ?) AS UNSIGNED)) AS n FROM tbl_action_points WHERE id LIKE ? FOR UPDATE", [prefix.length + 1, `${prefix}%`], db);
    const no = String(Number(n ?? 0) + 1).padStart(4, "0");
    const id = prefix + no;
    await execute("INSERT INTO tbl_action_points SET ?", [{ id, office_id: a.office, dept_id: a.dept, title: a.title.slice(0, 255), officer_name: a.officer, officer_designation: a.designation, deadline: a.deadline, status: "Not Started", stage: "Assigned", priority: a.priority, escalation: 0, meeting_no: a.meetingNo, meeting_date: toIso(a.meetingDate), file_no: `${a.code}/TL/${year}/${no}`, source: "TL meeting", updated_on: toIso(a.today), last_instruction: a.instruction, chair_level: true, sort_order: 10_000 + Number(no) }], db);
    const [{ k }] = await select<{ k: number | null }>("SELECT MAX(i.agenda_no) AS k FROM tbl_department_items i JOIN tbl_action_points p ON p.id = i.action_point_id WHERE p.office_id = ?", [a.office], db);
    await execute("INSERT INTO tbl_department_items (action_point_id, agenda_no, instruction, clip) VALUES (?)", [[id, Number(k ?? 0) + 1, a.instruction, "00:00:00"]], db);
    return id;
  },
  async escalate(id: string, status: ActionStatus, level: number, db: Db) {
    await execute("UPDATE tbl_action_points SET status = ?, escalation = ? WHERE id = ?", [status, level, id], db);
  },
  async update(id: string, p: ActionPointPatch, today: string, db: Db) {
    const set: Record<string, unknown> = { updated_on: toIso(today) };
    if (p.status) set.status = p.status;
    if (p.stage) set.stage = p.stage;
    if (p.deadline) set.deadline = toIso(p.deadline);
    if (p.escalation !== undefined) set.escalation = p.escalation;
    if (p.officer) Object.assign(set, { officer_name: p.officer, officer_designation: "Nodal Officer" });
    await execute("UPDATE tbl_action_points SET ? WHERE id = ?", [set, id], db);
  },

  /** Items on the next agenda that departments report on. */
  async items(office: string, today: string, dept?: string): Promise<DepartmentItem[]> {
    const rows = await select<ItemRow>(
      `SELECT a.*, i.agenda_no, i.instruction, i.clip, i.remark, i.reported, u.status AS update_status, u.remark AS update_remark
       FROM tbl_department_items i JOIN tbl_action_points a ON a.id = i.action_point_id
       LEFT JOIN tbl_item_updates u ON u.action_point_id = a.id AND u.is_draft = FALSE
       WHERE a.office_id = ? ${dept ? "AND a.dept_id = ?" : ""} ORDER BY i.agenda_no`,
      dept ? [office, dept] : [office],
    );
    return rows.map((r) => {
      const a = map(today)(r);
      return { id: a.id, agendaNo: r.agenda_no, title: a.title, instruction: r.instruction, source: a.meeting, clip: r.clip, deadline: a.deadline, daysLeft: a.daysLeft, status: r.update_status ?? a.status, updated: !!r.reported || !!r.update_status, fileNo: a.fileNo, remark: r.update_remark || r.remark || undefined };
    });
  },
  async drafts(office: string, dept?: string): Promise<Record<string, { status: ActionStatus; remark: string }>> {
    const rows = await select<{ id: string; status: ActionStatus; remark: string }>(
      `SELECT u.action_point_id AS id, u.status, u.remark FROM tbl_item_updates u JOIN tbl_action_points a ON a.id = u.action_point_id
       WHERE u.is_draft = TRUE AND a.office_id = ? ${dept ? "AND a.dept_id = ?" : ""}`,
      dept ? [office, dept] : [office],
    );
    return Object.fromEntries(rows.map(({ id, ...x }) => [id, x]));
  },
  async saveUpdate(u: { id: string; draft: boolean; status: ActionStatus; remark: string; by: string; at: string; via: "Portal" | "Mobile" }, db: Db) {
    await execute("REPLACE INTO tbl_item_updates (action_point_id, is_draft, status, remark, submitted_by, submitted_at, via) VALUES (?)", [[u.id, u.draft, u.status, u.remark, u.by, u.at, u.via]], db);
  },
  async clearDrafts(ids: string[], db: Db) {
    if (ids.length) await execute("DELETE FROM tbl_item_updates WHERE is_draft = TRUE AND action_point_id IN (?)", [ids], db);
  },
};
