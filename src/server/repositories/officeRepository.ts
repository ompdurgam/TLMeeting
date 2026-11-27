import "server-only";
import { fromJson, select } from "@/server/db/pool";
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
    return (await select<Row>("SELECT * FROM offices ORDER BY sort_order")).map(map);
  },
  /** The office asked for, or the first one when it does not exist. */
  async findOrDefault(id: string | null): Promise<OfficeSetup> {
    const rows = await select<Row>("SELECT * FROM offices ORDER BY id = ? DESC, sort_order LIMIT 1", [id]);
    if (!rows.length) throw new Error("No offices in the database. Run npm run db:seed.");
    return map(rows[0]);
  },
};
