import "server-only";
import { execute, fromJson, select, type Db } from "@/server/db/pool";
import type { Confidence } from "@/types/domain";
import type { Decision, Detection, DraftParagraph, DraftRow, Insight, OfficeContent, ReviewChange, ReviewComment, Snippet, SpokenLine, TranscriptLine } from "@/types/portal";

type LineRow = { spoken_at: string; speaker_name: string | null; speaker_designation: string | null; lang: "EN" | "HI"; content: string; marks: unknown; confidential: string | null; agenda_no: number | null; agenda_title: string | null };
const lineRows = (office: string, kind: "record" | "live") => select<LineRow>("SELECT * FROM tbl_transcript_lines WHERE office_id = ? AND kind = ? ORDER BY id", [office, kind]);

/** What was said and drafted: transcripts, decisions, draft proceedings, AI detections. */
export const recordRepository = {
  async spoken(office: string): Promise<SpokenLine[]> {
    return (await lineRows(office, "record")).map((r) => ({ t: r.spoken_at, who: r.speaker_name ?? "", des: r.speaker_designation ?? "", text: r.content, agendaNo: r.agenda_no ?? undefined, agendaTitle: r.agenda_title ?? undefined }));
  },
  async live(office: string): Promise<TranscriptLine[]> {
    return (await lineRows(office, "live")).map((r) => ({
      t: r.spoken_at,
      speaker: r.speaker_name ? { name: r.speaker_name, designation: r.speaker_designation ?? "" } : null,
      lang: r.lang,
      text: r.content,
      marks: fromJson<TranscriptLine["marks"] | null>(r.marks) ?? undefined,
      confidential: r.confidential ?? undefined,
      agendaNo: r.agenda_no ?? undefined,
      agendaTitle: r.agenda_title ?? undefined,
    }));
  },
  async snippets(office: string): Promise<Snippet[]> {
    return select("SELECT CONCAT('m', meeting_no) AS meeting, spoken_at AS ts, speaker, content AS text FROM tbl_transcript_snippets WHERE office_id = ? ORDER BY id", [office]);
  },
  async decisions(office: string): Promise<Decision[]> {
    return select("SELECT content AS text, dept_id AS dept, spoken_at AS ts FROM tbl_decisions WHERE office_id = ? ORDER BY id", [office]);
  },
  async paragraphs(office: string): Promise<DraftParagraph[]> {
    return select("SELECT id, section, content AS text, content_hi AS alt, confidence, state FROM tbl_draft_paragraphs WHERE office_id = ? ORDER BY sort_order", [office]);
  },
  async rows(office: string): Promise<DraftRow[]> {
    const rows = await select<Omit<DraftRow, "deadline" | "verified"> & { deadline: string | null; verified: number }>(
      "SELECT id, action_text AS action, dept_id AS dept, officer, deadline, priority, confidence, spoken_at AS ts, verified FROM tbl_draft_action_rows WHERE office_id = ? ORDER BY sort_order",
      [office],
    );
    return rows.map((r) => ({ ...r, deadline: r.deadline ?? "", verified: !!r.verified }));
  },
  async saveDraft(office: string, paras: Pick<DraftParagraph, "id" | "section" | "text" | "state">[], rows: (Omit<DraftRow, "confidence" | "ts"> & Partial<Pick<DraftRow, "confidence" | "ts">>)[], db: Db) {
    // Saved as shown: what was removed goes, what was added by hand comes in
    await execute("DELETE FROM tbl_draft_paragraphs WHERE office_id = ? AND id NOT IN (?)", [office, ["", ...paras.map((p) => p.id)]], db);
    await execute("DELETE FROM tbl_draft_action_rows WHERE office_id = ? AND id NOT IN (?)", [office, ["", ...rows.map((r) => r.id)]], db);
    for (const [i, p] of paras.entries()) {
      await execute("INSERT IGNORE INTO tbl_draft_paragraphs (office_id, id, section, content, content_hi, confidence, state, sort_order) VALUES (?)", [[office, p.id, p.section, p.text, "", "High", p.state, i]], db);
      // Changed wording no longer matches the stored Hindi, so that is cleared
      await execute("UPDATE tbl_draft_paragraphs SET content_hi = IF(content = ?, content_hi, ''), content = ?, state = ?, section = ? WHERE office_id = ? AND id = ?", [p.text, p.text, p.state, p.section, office, p.id], db);
    }
    for (const [i, r] of rows.entries()) {
      await execute("INSERT IGNORE INTO tbl_draft_action_rows (office_id, id, action_text, dept_id, officer, deadline, priority, confidence, spoken_at, verified, sort_order) VALUES (?)", [[office, r.id, r.action, r.dept, r.officer, r.deadline || null, r.priority, r.confidence ?? "High", r.ts ?? "00:00:00", r.verified, i]], db);
      await execute("UPDATE tbl_draft_action_rows SET action_text = ?, dept_id = ?, officer = ?, deadline = ?, priority = ?, verified = ? WHERE office_id = ? AND id = ?", [r.action, r.dept, r.officer, r.deadline || null, r.priority, r.verified, office, r.id], db);
    }
  },
  /** A new AI draft. Everything in it waits for a person to verify. */
  async replaceDraft(office: string, paras: Omit<DraftParagraph, "state" | "editing">[], rows: Omit<DraftRow, "verified">[], db: Db) {
    await execute("DELETE FROM tbl_draft_paragraphs WHERE office_id = ?", [office], db);
    await execute("DELETE FROM tbl_draft_action_rows WHERE office_id = ?", [office], db);
    await execute("INSERT INTO tbl_draft_paragraphs (office_id, id, section, content, content_hi, confidence, state, sort_order) VALUES ?", [paras.map((p, i) => [office, p.id, p.section, p.text, p.alt, p.confidence, "pending", i])], db);
    if (rows.length) await execute("INSERT INTO tbl_draft_action_rows (office_id, id, action_text, dept_id, officer, deadline, priority, confidence, spoken_at, verified, sort_order) VALUES ?", [rows.map((r, i) => [office, r.id, r.action, r.dept, r.officer, r.deadline || null, r.priority, r.confidence, r.ts, false, i])], db);
  },
  async replaceInsights(office: string, insights: Insight[], db: Db) {
    await execute("DELETE FROM tbl_insights WHERE office_id = ?", [office], db);
    await execute("INSERT INTO tbl_insights (office_id, kind, content, confidence, cta, sources) VALUES ?", [insights.map((x) => [office, x.kind, x.text, x.confidence, x.cta, JSON.stringify(x.sources)])], db);
  },
  async changes(office: string): Promise<ReviewChange[]> {
    return select("SELECT kind, content AS text, changed_by AS who FROM tbl_review_changes WHERE office_id = ? ORDER BY id", [office]);
  },
  async comments(office: string): Promise<ReviewComment[]> {
    return select("SELECT author AS who, author_role AS role, written_at AS time, content AS text FROM tbl_review_comments WHERE office_id = ? ORDER BY id", [office]);
  },
  async addComment(office: string, c: ReviewComment, db?: Db) {
    await execute("INSERT INTO tbl_review_comments (office_id, author, author_role, written_at, content) VALUES (?)", [[office, c.who, c.role, c.time, c.text]], db);
  },
  async detections(office: string): Promise<Detection[]> {
    const rows = await select<{ id: string; kind: Detection["kind"]; content: string; dept_id: string | null; officer: string | null; deadline_text: string | null; deadline_date: string | null; confidence: Confidence; at_line: number }>(
      "SELECT * FROM tbl_live_detections WHERE office_id = ? ORDER BY sort_order",
      [office],
    );
    return rows.map((r) => ({ id: r.id, kind: r.kind, text: r.content, dept: r.dept_id ?? undefined, officer: r.officer ?? undefined, deadline: r.deadline_text ?? undefined, parsed: r.deadline_date ?? undefined, confidence: r.confidence, state: r.id.startsWith("a") ? "accepted" : "pending", atLine: r.at_line }));
  },
  async insights(office: string): Promise<Insight[]> {
    const rows = await select<Omit<Insight, "text" | "sources"> & { content: string; sources: unknown }>("SELECT kind, content, confidence, cta, sources FROM tbl_insights WHERE office_id = ? ORDER BY id", [office]);
    return rows.map((r) => ({ kind: r.kind, text: r.content, confidence: r.confidence, cta: r.cta, sources: fromJson<string[]>(r.sources) }));
  },
  async content(office: string): Promise<OfficeContent> {
    const rows = await select<{ content_key: string; payload: unknown }>("SELECT content_key, payload FROM tbl_office_content WHERE office_id = ?", [office]);
    return Object.fromEntries(rows.map((r) => [r.content_key, fromJson(r.payload)])) as OfficeContent;
  },
  async askRules(office: string) {
    return (await select<{ pattern: string; payload: unknown }>("SELECT pattern, payload FROM tbl_ask_answers WHERE office_id = ? ORDER BY id", [office])).map((r) => ({ pattern: r.pattern, payload: r.payload }));
  },
};
