import "server-only";
import { execute, select, type Db } from "@/server/db/pool";
import type { Detection } from "@/types/portal";

/** What is recorded while a meeting runs, and how it becomes the record of the last meeting. */
export const liveRepository = {
  async addLine(office: string, l: { at: string; name: string | null; designation: string | null; text: string; lang: "EN" | "HI" }, db?: Db) {
    await execute("INSERT INTO transcript_lines (office_id, kind, spoken_at, speaker_name, speaker_designation, lang, content) VALUES (?)", [[office, "live", l.at, l.name, l.designation, l.lang, l.text]], db);
  },
  async acceptDetection(office: string, d: Omit<Detection, "id" | "state">, db: Db) {
    const [{ n }] = await select<{ n: number }>("SELECT COUNT(*) AS n FROM live_detections WHERE office_id = ? FOR UPDATE", [office], db);
    await execute("INSERT INTO live_detections (office_id, id, kind, content, dept_id, officer, deadline_text, deadline_date, confidence, at_line, sort_order) VALUES (?)", [[office, `a${Date.now() % 1e8}`, d.kind, d.text, d.dept ?? null, d.officer ?? null, d.deadline ?? null, d.parsed ?? null, d.confidence, d.atLine, Number(n)]], db);
    await execute("UPDATE live_sessions SET captured = captured + 1 WHERE office_id = ?", [office], db);
  },
  async accepted(office: string, db: Db) {
    return select<{ content: string; dept_id: string | null; officer: string | null; deadline_date: string | null; confidence: string; at_line: number }>("SELECT * FROM live_detections WHERE office_id = ? AND id LIKE 'a%' ORDER BY sort_order", [office], db);
  },
  /** The live transcript becomes the record; the next meeting starts empty. */
  async closeMeeting(office: string, db: Db) {
    await execute("DELETE FROM transcript_lines WHERE office_id = ? AND kind = 'record'", [office], db);
    await execute("UPDATE transcript_lines SET kind = 'record' WHERE office_id = ? AND kind = 'live'", [office], db);
    for (const t of ["decisions", "draft_paragraphs", "draft_action_rows", "review_changes", "review_comments", "live_detections"]) await execute("DELETE FROM ?? WHERE office_id = ?", [t, office], db);
    // These described the meeting before
    await execute("DELETE FROM office_content WHERE office_id = ? AND content_key IN ('summary','chapters','captured','captions','itemContext','proceedingsDocument','attendanceNote','carriedForward','perDepartment','otherReviews','aiSuggestions','publishWarnings','brief')", [office], db);
    await execute("UPDATE live_sessions SET item = 1, captured = 0, confidential = FALSE WHERE office_id = ?", [office], db);
  },
  async setNext(office: string, no: number, db: Db) {
    await execute("UPDATE meetings SET created_in_portal = FALSE WHERE office_id = ? AND no = ?", [office, no], db);
    await execute("UPDATE offices SET next_meeting_no = ? WHERE id = ?", [no, office], db);
  },
  /** Starts with an empty transcript and the agenda from the top. */
  async start(office: string, no: number, by: string, db: Db) {
    await this.setNext(office, no, db);
    await execute("UPDATE meetings SET status = 'Live', started_at = UTC_TIMESTAMP(), started_by = ?, ended_at = NULL, ended_by = NULL WHERE office_id = ? AND no = ?", [by, office, no], db);
    await execute("DELETE FROM transcript_lines WHERE office_id = ? AND kind = 'live'", [office], db);
    await execute("DELETE FROM live_detections WHERE office_id = ?", [office], db);
    await execute("UPDATE agenda_items SET status = 'Upcoming', used = NULL WHERE office_id = ? AND meeting_no = ?", [office, no], db);
    await execute("INSERT INTO live_sessions (office_id, item, captured, confidential) VALUES (?, 1, 0, FALSE) ON DUPLICATE KEY UPDATE item = 1, captured = 0, confidential = FALSE", [office], db);
  },
  async end(office: string, no: number, by: string, db: Db) {
    await execute("UPDATE meetings SET status = 'Processing', ended_at = UTC_TIMESTAMP(), ended_by = ? WHERE office_id = ? AND no = ?", [by, office, no], db);
  },
  async moveOn(office: string, held: number, next: number, db: Db) {
    await execute("UPDATE meetings SET created_in_portal = FALSE, updates_received = NULL WHERE office_id = ? AND no IN (?, ?)", [office, held, next], db);
    await execute("UPDATE meetings SET status = 'Agenda Published' WHERE office_id = ? AND no = ? AND status = 'Scheduled'", [office, next], db);
    await execute("UPDATE offices SET last_meeting_no = ?, next_meeting_no = ? WHERE id = ?", [held, next, office], db);
  },
  async toSnippets(office: string, meeting: number, db: Db) {
    await execute("INSERT INTO transcript_snippets (office_id, meeting_no, spoken_at, speaker, content) SELECT office_id, ?, spoken_at, COALESCE(speaker_designation, 'Unknown speaker'), content FROM transcript_lines WHERE office_id = ? AND kind = 'record' AND confidential IS NULL AND content <> ''", [meeting, office], db);
  },
};
