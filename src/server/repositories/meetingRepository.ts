import "server-only";
import { toDmy, toIso } from "@/lib/dates";
import { execute, select, type Db } from "@/server/db/pool";
import type { Meeting, MeetingStatus } from "@/types/domain";
import type { AgendaItem, LiveSession, Proceedings } from "@/types/portal";

type Row = {
  no: number; title: string; meeting_date: string; meeting_time: string; chair: string; venue: string; vc: string | null; vc_link: string | null; departments_count: number; status: MeetingStatus; action_points_count: number;
  started_at: string | null; started_by: string | null; proceedings: Proceedings | null; weekday: string | null; countdown: string | null; cutoff: string | null; updates_received: number | null; updates_total: number | null; created_in_portal: number;
};
type AgendaRow = { meeting_no: number; no: number; title: string; dept_id: string; minutes: number; used: number | null; status: AgendaItem["status"]; source: AgendaItem["source"]; file_no: string | null };
export type MeetingRecord = Meeting & { vcLink: string; /** UTC */ startedAt: string | null; startedBy: string | null; proceedings: Proceedings | null; day: string; countdown: string; cutoff: string; updatesReceived: number; updatesTotal: number; published: boolean };

const map = (r: Row): MeetingRecord => ({
  id: `m${r.no}`,
  no: r.no,
  title: r.title,
  date: toDmy(r.meeting_date),
  time: r.meeting_time,
  chair: r.chair,
  venue: r.venue,
  vc: r.vc ?? undefined,
  vcLink: r.vc_link ?? "",
  startedAt: r.started_at && `${r.started_at.replace(" ", "T")}Z`,
  startedBy: r.started_by,
  departments: r.departments_count,
  status: r.status,
  actionPoints: r.action_points_count,
  proceedings: r.proceedings,
  day: r.weekday ?? "",
  countdown: r.countdown ?? "",
  cutoff: r.cutoff ?? "",
  updatesReceived: r.updates_received ?? 0,
  updatesTotal: r.updates_total ?? 0,
  published: !!r.created_in_portal,
});

export const meetingRepository = {
  /** Held until the transaction ends, so two people cannot start or end meetings at once. */
  async lockOffice(office: string, db: Db) {
    await select("SELECT id FROM master_offices WHERE id = ? FOR UPDATE", [office], db);
  },
  async list(office: string, db?: Db) {
    return (await select<Row>("SELECT * FROM tbl_meetings WHERE office_id = ? ORDER BY sort_order, no", [office], db)).map(map);
  },
  async agendas(office: string): Promise<Record<number, AgendaItem[]>> {
    const rows = await select<AgendaRow>("SELECT * FROM tbl_agenda_items WHERE office_id = ? ORDER BY meeting_no, no", [office]);
    const out: Record<number, AgendaItem[]> = {};
    for (const r of rows) (out[r.meeting_no] ??= []).push({ no: r.no, title: r.title, dept: r.dept_id, minutes: r.minutes, used: r.used ?? undefined, status: r.status, source: r.source, fileNo: r.file_no ?? undefined });
    return out;
  },
  async invitees(office: string): Promise<Record<number, string[]>> {
    const rows = await select<{ no: number; dept: string }>("SELECT meeting_no AS no, dept_id AS dept FROM tbl_meeting_departments WHERE office_id = ?", [office]);
    const out: Record<number, string[]> = {};
    for (const r of rows) (out[r.no] ??= []).push(r.dept);
    return out;
  },
  /** Next free number. Locks the office's meetings so two people cannot take the same one. */
  async nextNumber(office: string, db: Db) {
    const rows = await select<{ no: number }>("SELECT no FROM tbl_meetings WHERE office_id = ? ORDER BY no DESC LIMIT 1 FOR UPDATE", [office], db);
    return (rows[0]?.no ?? 0) + 1;
  },
  async create(office: string, m: { no: number; title: string; date: string; time: string; chair: string; venue: string; vc?: string; vcLink: string; cutoff: string; departmentIds: string[]; agenda: { title: string; dept: string; minutes: number; source: string }[]; status?: MeetingStatus }, db: Db) {
    await execute(
      "INSERT INTO tbl_meetings SET ?",
      [{ office_id: office, no: m.no, title: m.title, meeting_date: toIso(m.date), meeting_time: m.time, chair: m.chair, venue: m.venue, vc: m.vc ?? null, vc_link: m.vcLink || null, departments_count: m.departmentIds.length, status: m.status ?? "Agenda Published", cutoff: m.cutoff, created_in_portal: true, sort_order: 1000 + m.no }],
      db,
    );
    await execute("INSERT INTO tbl_meeting_departments (office_id, meeting_no, dept_id) VALUES ?", [m.departmentIds.map((d) => [office, m.no, d])], db);
    if (m.agenda.length) await execute("INSERT INTO tbl_agenda_items (office_id, meeting_no, no, title, dept_id, minutes, source) VALUES ?", [m.agenda.map((a, i) => [office, m.no, i + 1, a.title, a.dept, a.minutes, a.source])], db);
  },
  async replaceAgenda(office: string, no: number, departmentIds: string[], agenda: { title: string; dept: string; minutes: number; source: string }[], db: Db) {
    await execute("DELETE FROM tbl_meeting_departments WHERE office_id = ? AND meeting_no = ?", [office, no], db);
    if (departmentIds.length) {
      await execute("INSERT INTO tbl_meeting_departments (office_id, meeting_no, dept_id) VALUES ?", [departmentIds.map((d) => [office, no, d])], db);
    }
    await execute("DELETE FROM tbl_agenda_items WHERE office_id = ? AND meeting_no = ?", [office, no], db);
    if (agenda.length) {
      await execute("INSERT INTO tbl_agenda_items (office_id, meeting_no, no, title, dept_id, minutes, source) VALUES ?", [agenda.map((a, i) => [office, no, i + 1, a.title, a.dept, a.minutes, a.source])], db);
    }
    await execute(
      "UPDATE tbl_meetings SET departments_count = ?, status = CASE WHEN status = 'Scheduled' THEN 'Agenda Published' ELSE status END WHERE office_id = ? AND no = ?",
      [departmentIds.length, office, no],
      db,
    );
  },
  /** Puts an item after another one; the rest move down by one. */
  async insertItem(office: string, meeting: number, after: number, a: { title: string; dept: string }, db: Db) {
    await execute("UPDATE tbl_agenda_items SET no = no + 1 WHERE office_id = ? AND meeting_no = ? AND no > ? ORDER BY no DESC", [office, meeting, after], db);
    await execute("INSERT INTO tbl_agenda_items (office_id, meeting_no, no, title, dept_id, minutes, source) VALUES (?)", [[office, meeting, after + 1, a.title, a.dept, 5, "Manual"]], db);
  },
  async proceedings(office: string, no: number, db: Db): Promise<Proceedings | null> {
    return (await select<{ p: Proceedings | null }>("SELECT proceedings AS p FROM tbl_meetings WHERE office_id = ? AND no = ? FOR UPDATE", [office, no], db))[0]?.p ?? null;
  },
  async setProceedings(office: string, no: number, proceedings: Proceedings, status: MeetingStatus, db: Db) {
    await execute("UPDATE tbl_meetings SET proceedings = ?, status = ? WHERE office_id = ? AND no = ?", [proceedings, status, office, no], db);
  },
  async reschedule(office: string, no: number, m: { date: string; time: string; cutoff: string; venue?: string }, db: Db) {
    await execute(
      "UPDATE tbl_meetings SET meeting_date = ?, meeting_time = ?, cutoff = ?, venue = COALESCE(?, venue) WHERE office_id = ? AND no = ?",
      [toIso(m.date), m.time, m.cutoff, m.venue ?? null, office, no],
      db,
    );
  },

  async live(office: string): Promise<LiveSession> {
    const [r] = await select<{ item: number; captured: number; confidential: number }>("SELECT item, captured, confidential FROM tbl_live_sessions WHERE office_id = ?", [office]);
    return r ? { item: r.item, captured: r.captured, confidential: !!r.confidential } : { item: 1, captured: 0, confidential: false };
  },
  async setLive(office: string, p: Partial<LiveSession>) {
    await execute("UPDATE tbl_live_sessions SET ? WHERE office_id = ?", [p, office]);
  },
};
