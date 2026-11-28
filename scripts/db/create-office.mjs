// Sets up a real office, without sample records, from a JSON file.   node scripts/db/create-office.mjs my-office.json
import { readFileSync } from "node:fs";
import { checkMark, connect, run } from "./connection.mjs";

const COLOURS = ["health", "school", "finance", "revenue", "rural", "pwd", "water", "home", "agri", "energy", "social", "wcd", "higher", "industries", "labour", "transport", "housing", "forest", "fisheries", "tourism", "it", "cooperation", "food", "planning"];
const need = (o, keys, where) => keys.forEach((k) => {
  if (!o[k] || (Array.isArray(o[k]) && !o[k].length)) throw new Error(`"${k}" is missing in ${where}`);
});

run(async () => {
  const file = process.argv[2];
  if (!file) throw new Error("Give the office file, for example config/office.example.json");
  const o = JSON.parse(readFileSync(file, "utf8"));
  need(o, ["id", "level", "designation", "officer", "jurisdiction", "org", "scope", "meetingName", "code", "sectionOfficer", "sectionDesignation", "reportsTo", "venues", "ladder", "master_departments", "firstMeeting"], file);
  if (!/^[a-z]{2,20}$/.test(o.id)) throw new Error("id: 2 to 20 small letters");
  if (o.ladder.length !== 4) throw new Error("ladder: four levels, the last one the Chair");
  o.departments.forEach((d) => need(d, ["id", "name", "short", "hod"], `department ${d.name}`));
  const m = o.firstMeeting;
  need(m, ["date", "time"], "firstMeeting");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.date) || !/^\d{2}:\d{2} (AM|PM)$/.test(m.time)) throw new Error("firstMeeting: date as 2026-12-01, time as 11:00 AM");

  const db = await connect();
  await checkMark(db);
  await db.beginTransaction();
  try {
    const put = (table, row) => db.query("INSERT INTO ?? SET ?", [table, Object.fromEntries(Object.entries(row).map(([k, v]) => [k, Array.isArray(v) ? JSON.stringify(v) : v]))]);
    const [[{ n }]] = await db.query("SELECT COUNT(*) AS n FROM master_offices");
    await put("master_offices", { id: o.id, level: o.level, designation: o.designation, officer: o.officer, jurisdiction: o.jurisdiction, org: o.org, scope: o.scope, meeting_name: o.meetingName, code: o.code, section_officer: o.sectionOfficer, section_designation: o.sectionDesignation, reports_to: o.reportsTo, parichay: "", venues: o.venues, ladder: o.ladder, head_title: o.headTitle ?? "Head of Department", is_state: false, officers_count: o.departments.length + 2, agenda_total: 0, next_meeting_no: 1, last_meeting_no: 0, sort_order: Number(n) });
    for (const [i, d] of o.departments.entries()) {
      await put("master_departments", { id: `${o.id}-${d.id}`, office_id: o.id, name: d.name, name_hi: d.nameHi ?? "", short_name: d.short, color_key: COLOURS[i % COLOURS.length], hod: d.hod, nodal_officer: d.nodal ?? "", performance_index: 0, performance_rank: 0, rank_change: 0, total: 0, completed: 0, pending: 0, overdue: 0, avg_days: 0, ageing: [0, 0, 0, 0], sort_order: i });
      await put("tbl_department_updates", { office_id: o.id, dept_id: `${o.id}-${d.id}`, state: "Not submitted", done: 0, total: 0, sort_order: i });
    }
    const base = { office_id: o.id, chair: o.designation, venue: o.venues[0], departments_count: o.departments.length };
    // Number 0 stands for "no meeting held yet"
    await put("tbl_meetings", { ...base, no: 0, title: "No meeting held yet", meeting_date: m.date, meeting_time: m.time, status: "Proceedings Issued", proceedings: "issued" });
    await put("tbl_meetings", { ...base, no: 1, title: m.title ?? `${o.meetingName} #1`, meeting_date: m.date, meeting_time: m.time, status: "Agenda Published" });
    await put("tbl_live_sessions", { office_id: o.id, item: 1, captured: 0, confidential: false });
    await db.query("INSERT IGNORE INTO master_settings (setting_key, payload) VALUES ('ai', '{\"enabled\":true,\"vocabulary\":[]}')");
    // Shared by all offices, and editable in Admin. Templates start as Pending: no gateway has approved them.
    for (const x of JSON.parse(readFileSync("db/seeds/26_message_templates.json", "utf8"))) await db.query("INSERT IGNORE INTO master_message_templates SET ?", [{ ...x, status: "Pending" }]);
    for (const x of JSON.parse(readFileSync("db/seeds/27_time_limits.json", "utf8"))) await db.query("INSERT IGNORE INTO master_time_limits SET ?", [x]);
    await db.commit();
    console.log(`✓ ${o.designation}: ${o.departments.length} departments. Create its accounts in Admin → Users.`);
  } catch (e) {
    await db.rollback();
    throw e;
  }
  await db.end();
});
