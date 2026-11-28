import "server-only";
import { execute, fromJson, select, type Db } from "@/server/db/pool";
import type { Level, Office } from "@/types/portal";

type Row = {
  id: string; level: Level; designation: string; officer: string; jurisdiction: string; org: string; scope: string; meeting_name: string; code: string;
  section_officer: string; section_designation: string; reports_to: string; parichay: string; venues: unknown; ladder: unknown;
  head_title: string; is_state: number; officers_count: number; agenda_total: number; next_meeting_no: number; last_meeting_no: number;
};
export type OfficeSetup = Office & { headTitle: string; isState: boolean; officers: number; agendaTotal: number; nextNo: number; lastNo: number };

const map = (r: Row): OfficeSetup => ({
  id: r.id,
  level: r.level,
  designation: r.designation,
  officer: r.officer,
  jurisdiction: r.jurisdiction,
  org: r.org,
  scope: r.scope,
  meetingName: r.meeting_name,
  code: r.code,
  section: { officer: r.section_officer, designation: r.section_designation },
  venues: fromJson<string[]>(r.venues),
  ladder: fromJson<string[]>(r.ladder),
  reportsTo: r.reports_to,
  parichay: r.parichay,
  headTitle: r.head_title,
  isState: !!r.is_state,
  officers: r.officers_count,
  agendaTotal: r.agenda_total,
  nextNo: r.next_meeting_no,
  lastNo: r.last_meeting_no,
});

export const officeRepository = {
  async list(): Promise<OfficeSetup[]> {
    return (await select<Row>("SELECT * FROM master_offices ORDER BY sort_order")).map(map);
  },
  /** The office asked for, or the first one when it does not exist. */
  async findOrDefault(id: string | null): Promise<OfficeSetup> {
    const rows = await select<Row>("SELECT * FROM master_offices ORDER BY id = ? DESC, sort_order LIMIT 1", [id]);
    if (!rows.length) throw new Error("No offices in the database. Run npm run db:seed.");
    return map(rows[0]);
  },
  async create(a: { designation: string; officer: string; level: string; jurisdiction: string; reportsTo: string; sectionOfficer?: string; sectionDesignation?: string; parichay?: string }, db: Db) {
    const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const prefix = a.level === "District" ? "dc" : a.level === "Zila Panchayat" ? "zp" : "";
    const raw = prefix ? `${prefix}-${slug(a.jurisdiction) || slug(a.designation)}` : slug(a.jurisdiction || a.designation);
    const base = raw.slice(0, 20) || "office";
    const existing = new Set((await select<{ id: string }>("SELECT id FROM master_offices", [], db)).map((r) => r.id));
    let id = base;
    for (let n = 2; existing.has(id); n++) id = `${base.slice(0, 17)}-${n}`;
    const code = id.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase() || "TL";
    const [{ n }] = await select<{ n: number }>("SELECT COUNT(*) AS n FROM master_offices", [], db);
    const label = a.jurisdiction ? `${a.designation} · ${a.jurisdiction}` : a.designation;
    await execute(
      "INSERT INTO master_offices (id, level, designation, officer, jurisdiction, org, scope, meeting_name, code, section_officer, section_designation, reports_to, parichay, venues, ladder, head_title, is_state, officers_count, agenda_total, next_meeting_no, last_meeting_no, sort_order) VALUES (?)",
      [[id, a.level, a.designation, a.officer, a.jurisdiction, label, `${a.level} TL reviews (${a.jurisdiction})`, `${label} TL Review`, code, a.sectionOfficer || "TL Section", a.sectionDesignation || `Section Officer, ${label}`, a.reportsTo, a.parichay ?? "", JSON.stringify(["Conference Hall", "Chamber"]), JSON.stringify(["Officer", "HoD", "Secretary", "Chair"]), "Head of Department", a.level === "State" ? 1 : 0, 0, 0, 0, 0, Number(n)]],
      db,
    );
    await execute("INSERT INTO tbl_live_sessions (office_id, item, captured, confidential) VALUES (?, 1, 0, FALSE)", [id], db);
    const defaults: [string, unknown][] = [
      ["kpis", { total: "0", pending: "0", overdue: "0", dueWeek: "0", compliance: "0%", escalated: "0" }],
      ["kpiSparks", { total: [], week: [], compliance: [], escalated: [] }],
      ["deltas", { total: "", pending: "", overdue: "", week: "", compliance: "", escalated: "" }],
      ["trend", { labels: [], pending: [], overdue: [] }],
      ["summary", []],
      ["chapters", []],
      ["captured", []],
      ["prompts", ["What is overdue?", "Which departments improved most?"]],
    ];
    for (const [k, v] of defaults) {
      await execute("INSERT INTO tbl_office_content (office_id, content_key, payload) VALUES (?)", [[id, k, JSON.stringify(v)]], db);
    }
    return id;
  },
};
