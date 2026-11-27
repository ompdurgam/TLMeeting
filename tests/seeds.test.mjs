import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const table = Object.fromEntries(
  readdirSync("db/seeds").map((f) => [f.replace(/^\d+_|\.json$/g, ""), JSON.parse(readFileSync(`db/seeds/${f}`, "utf8"))]),
);

test("every record belongs to a known office, and its department to the same office", () => {
  const offices = new Set(table.offices.map((o) => o.id));
  const deptOffice = new Map(table.departments.map((d) => [d.id, d.office_id]));
  for (const [name, rows] of Object.entries(table))
    for (const r of rows) {
      if (r.office_id) assert.ok(offices.has(r.office_id), `${name}: office ${r.office_id}`);
      if (r.office_id && r.dept_id) assert.equal(deptOffice.get(r.dept_id), r.office_id, `${name}: department ${r.dept_id}`);
    }
});
test("each office has its next and last meeting, a live session and the content its screens need", () => {
  for (const o of table.offices) {
    const nos = table.meetings.filter((m) => m.office_id === o.id).map((m) => m.no);
    assert.ok(nos.includes(o.next_meeting_no) && nos.includes(o.last_meeting_no), o.id);
    assert.ok(table.live_sessions.some((l) => l.office_id === o.id), o.id);
    const keys = table.office_content.filter((c) => c.office_id === o.id).map((c) => c.content_key);
    for (const k of ["kpis", "kpiSparks", "deltas", "trend", "summary", "chapters", "captured", "prompts"]) assert.ok(keys.includes(k), `${o.id}: ${k}`);
  }
});
test("IDs are unique", () => {
  for (const name of ["offices", "departments", "action_points", "extension_requests", "portal_users"]) {
    const ids = table[name].map((r) => r.id ?? r.parichay);
    assert.equal(new Set(ids).size, ids.length, name);
  }
});
test("JSON payloads are objects or lists, which every MySQL version returns the same way", () => {
  for (const name of ["office_content", "settings", "ask_answers"]) for (const r of table[name]) assert.equal(typeof r.payload, "object", `${name}: ${r.content_key ?? r.setting_key}`);
});
