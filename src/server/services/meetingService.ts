import "server-only";
import { createHash } from "node:crypto";
import { addDays, clockTime, dayNumber, to12Hour, toDmy } from "@/lib/dates";
import { demoMode } from "@/config/env";
import { transaction, type Db } from "@/server/db/pool";
import type { Context } from "@/server/http/context";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/server/http/errors";
import { actionPointRepository } from "@/server/repositories/actionPointRepository";
import { messageRepository } from "@/server/repositories/messageRepository";
import { auditRepository } from "@/server/repositories/auditRepository";
import { departmentRepository } from "@/server/repositories/departmentRepository";
import { meetingRepository } from "@/server/repositories/meetingRepository";
import { recordRepository } from "@/server/repositories/recordRepository";
import type { AgendaUpdate, DraftSave, MeetingCreate, MeetingReschedule, ProceedingsStep } from "@/server/validation/schemas";
import type { LiveSession } from "@/types/portal";
import { confirmPassword } from "./authService";
import { timestamp, today } from "./clock";
import { requireLive, reviewWaiting } from "./sessionService";

/** Updates close two days before the meeting. */
export const cutoffFor = (dmy: string) => `${addDays(dmy, -2)}, 05:00 PM`;

export async function publishMeeting(input: MeetingCreate, ctx: Context) {
  const [{ date: now }, at] = await Promise.all([today(), timestamp()]);
  const date = toDmy(input.date);
  if (dayNumber(date) < dayNumber(now)) throw new ValidationError(`Choose a date from ${now} onwards.`);
  const deptList = await departmentRepository.list(ctx.office.id);
  const deptById = new Map(deptList.map((d) => [d.id, d]));
  if (![...input.departmentIds, ...input.agenda.map((a) => a.dept)].every((d) => deptById.has(d))) throw new ForbiddenError("A department outside this office was selected.");
  const departmentIds = [...new Set([...input.departmentIds, ...input.agenda.map((a) => a.dept)])];
  return transaction(async (db) => {
    const no = await meetingRepository.nextNumber(ctx.office.id, db);
    await meetingRepository.create(ctx.office.id, { no, title: input.title, date, time: to12Hour(input.time), chair: input.chair, venue: input.venue, vc: input.hybrid ? "Video conference" : undefined, vcLink: input.hybrid ? input.vcLink : "", cutoff: cutoffFor(date), departmentIds, agenda: input.agenda }, db);
    for (const a of input.agenda) {
      if (a.source === "Auto") continue;
      const d = deptById.get(a.dept);
      await actionPointRepository.create(
        {
          office: ctx.office.id,
          code: ctx.office.code,
          dept: a.dept,
          title: a.title,
          officer: d?.nodal || d?.hod || "Nodal Officer",
          designation: d?.hod || "Department Officer",
          deadline: input.date,
          priority: "Normal",
          meetingNo: no,
          meetingDate: date,
          today: now,
          instruction: a.title,
        },
        db,
      );
    }
    await auditRepository.add(ctx.office.id, { at, who: ctx.who, what: "Meeting published", target: `Meeting #${no}`, before: "Draft", after: "Agenda Published" }, db);
    for (const dept of departmentIds) await messageRepository.notify(ctx.office.id, { channel: "Portal", dept, meeting: `#${no}`, title: `Agenda published · TL Meeting #${no}`, body: `${date}, ${to12Hour(input.time)}. Please submit your updates before the cut-off.`, date: now, time: clockTime() }, db);
    return { no };
  });
}

export async function republishAgenda(input: AgendaUpdate, ctx: Context) {
  const no = ctx.office.nextNo;
  if (!no) throw new NotFoundError("No upcoming meeting found.");
  const [{ date: now }, at, deptList, existingAps] = await Promise.all([
    today(),
    timestamp(),
    departmentRepository.list(ctx.office.id),
    actionPointRepository.list(ctx.office.id, (await today()).date),
  ]);
  const deptById = new Map(deptList.map((d) => [d.id, d]));
  if (![...input.departmentIds, ...input.agenda.map((a) => a.dept)].every((d) => deptById.has(d))) {
    throw new ForbiddenError("A department outside this office was selected.");
  }
  const departmentIds = [...new Set([...input.departmentIds, ...input.agenda.map((a) => a.dept)])];
  const existingKeys = new Set(existingAps.map((a) => `${a.dept}:${a.title.trim().toLowerCase()}`));
  return transaction(async (db) => {
    const meeting = (await meetingRepository.list(ctx.office.id, db)).find((m) => m.no === no);
    await meetingRepository.replaceAgenda(ctx.office.id, no, departmentIds, input.agenda, db);
    for (const a of input.agenda) {
      if (a.source === "Auto") continue;
      const key = `${a.dept}:${a.title.trim().toLowerCase()}`;
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);
      const d = deptById.get(a.dept);
      await actionPointRepository.create(
        {
          office: ctx.office.id,
          code: ctx.office.code,
          dept: a.dept,
          title: a.title,
          officer: d?.nodal || d?.hod || "Nodal Officer",
          designation: d?.hod || "Department Officer",
          deadline: meeting ? meeting.date.split("-").reverse().join("-") : now.split("-").reverse().join("-"),
          priority: "Normal",
          meetingNo: no,
          meetingDate: meeting?.date ?? now,
          today: now,
          instruction: a.title,
        },
        db,
      );
    }
    await auditRepository.add(ctx.office.id, { at, who: ctx.who, what: "Agenda changed and republished", target: `Meeting #${no}`, before: meeting?.status ?? "Scheduled", after: "Agenda Published" }, db);
    return { no };
  });
}

/** Moves a scheduled/published meeting to another date/time and notifies invited departments. */
export async function rescheduleMeeting(no: number, input: MeetingReschedule, ctx: Context) {
  const [{ date: now }, at] = await Promise.all([today(), timestamp()]);
  const date = toDmy(input.date);
  if (dayNumber(date) < dayNumber(now)) throw new ValidationError(`Choose a date from ${now} onwards.`);
  const time = to12Hour(input.time);
  return transaction(async (db) => {
    await meetingRepository.lockOffice(ctx.office.id, db);
    const m = (await meetingRepository.list(ctx.office.id, db)).find((x) => x.no === no);
    if (!m) throw new NotFoundError("This meeting was not found.");
    if (m.status !== "Agenda Published" && m.status !== "Scheduled") {
      throw new ConflictError("Only upcoming scheduled meetings can be rescheduled.");
    }
    const cutoff = cutoffFor(date);
    await meetingRepository.reschedule(ctx.office.id, no, { date, time, cutoff, venue: input.venue }, db);
    await auditRepository.add(
      ctx.office.id,
      { at, who: ctx.who, what: "Meeting rescheduled", target: `Meeting #${no}`, before: `${m.date}, ${m.time}`, after: `${date}, ${time}`, note: input.reason },
      db,
    );
    const invitees = (await meetingRepository.invitees(ctx.office.id))[no];
    const depts = invitees?.length ? invitees : (await departmentRepository.list(ctx.office.id)).map((d) => d.id);
    for (const dept of new Set(depts)) {
      await messageRepository.notify(
        ctx.office.id,
        {
          channel: "Portal",
          dept,
          meeting: `#${no}`,
          title: `Meeting rescheduled · TL Meeting #${no}`,
          body: `Moved to ${date}, ${time}${input.venue ? ` (${input.venue})` : ""}.${input.reason ? ` Reason: ${input.reason}` : ""}`,
          date: now,
          time: clockTime(),
        },
        db,
      );
    }
    return { no, date, time, cutoff };
  });
}

/* ---------- Draft proceedings: verified by the section, signed by the chair, then issued ---------- */

export async function saveDraft(input: DraftSave, ctx: Context) {
  await transaction(async (db) => {
    if ((await meetingRepository.proceedings(ctx.office.id, ctx.office.lastNo, db)) !== "review") throw new ConflictError("This draft has already been sent to the Chair.");
    await recordRepository.saveDraft(ctx.office.id, input.paragraphs, input.rows, db);
  });
}

export async function sendForApproval(input: DraftSave, ctx: Context) {
  const incomplete = input.rows.filter((r) => !r.dept || !r.officer || !r.deadline).length;
  if (incomplete) throw new ValidationError(`${incomplete} action points need a department, officer and deadline.`);
  await saveDraft(input, ctx);
  await moveProceedings(ctx, ["review"], "approval", "Sent for Chair approval", "Ready for Review", "Awaiting Chair Approval");
}

async function moveProceedings(ctx: Context, from: string[], to: "review" | "approval" | "signed" | "issued", what: string, before: string, after: string, note?: string, also?: (db: Db) => Promise<void>) {
  const at = await timestamp();
  await transaction(async (db) => {
    const { id, lastNo } = ctx.office;
    const now = await meetingRepository.proceedings(id, lastNo, db);
    if (!now || !from.includes(now)) throw new ConflictError("The proceedings have moved on. Reload this page to see where they are.");
    await meetingRepository.setProceedings(id, lastNo, to, to === "issued" ? "Proceedings Issued" : to === "review" ? "Ready for Review" : "Awaiting Chair Approval", db);
    if (note) await recordRepository.addComment(id, { who: ctx.who, role: ctx.designation, time: at, text: note }, db);
    await auditRepository.add(id, { at, who: ctx.who, what, target: `Meeting #${lastNo}`, before, after, note }, db);
    await also?.(db);
  });
}

export function stepProceedings(input: ProceedingsStep, ctx: Context) {
  if (input.step === "sign") return sign(input.password, ctx);
  if (input.step === "issue") return issue(ctx);
  return moveProceedings(ctx, ["approval"], "review", "Changes requested", "Awaiting Chair Approval", "Ready for Review", `Changes requested: ${input.note}`);
}

/** Approval in the portal, with the password asked again. It is not an Aadhaar or DSC signature. The fingerprint shows later what was approved. */
async function sign(password: string, ctx: Context) {
  if (!demoMode()) await confirmPassword(ctx.parichay, password);
  const { id } = ctx.office;
  const [paras, rows] = await Promise.all([recordRepository.paragraphs(id), recordRepository.rows(id)]);
  const fingerprint = createHash("sha256").update(JSON.stringify([paras.filter((p) => p.state !== "rejected").map((p) => [p.section, p.text]), rows.map((r) => [r.action, r.dept, r.officer, r.deadline, r.priority])])).digest("hex");
  return moveProceedings(ctx, ["approval"], "signed", "Approved and signed", "Draft", `Signed · SHA-256 ${fingerprint}`);
}

/** Issues the signed proceedings: every verified row becomes an action point, and its department is told. */
async function issue(ctx: Context) {
  const { id, lastNo } = ctx.office;
  const [{ date }, rows, meetings] = await Promise.all([today(), recordRepository.rows(id), meetingRepository.list(id)]);
  const held = meetings.find((m) => m.no === lastNo);
  if (!held) throw new ConflictError("There is no meeting to issue.");
  await moveProceedings(ctx, ["signed"], "issued", "Proceedings issued", "Awaiting Chair Approval", "Proceedings Issued", undefined, async (db) => {
    for (const r of rows.filter((x) => x.dept && x.officer && x.deadline)) {
      const ap = await actionPointRepository.create({ office: id, code: ctx.office.code, dept: r.dept, title: r.action, officer: r.officer, designation: ctx.office.headTitle, deadline: r.deadline, priority: r.priority, meetingNo: lastNo, meetingDate: held.date, today: date, instruction: r.action }, db);
      await messageRepository.notify(id, { channel: "Portal", dept: r.dept, meeting: `#${lastNo}`, title: "New action point assigned", body: `${ap} · ${r.action} · Deadline ${toDmy(r.deadline)}.`, date, time: clockTime() }, db);
    }
    await reviewWaiting(ctx.office, db);
  });
}

export async function addReviewComment(text: string, ctx: Context) {
  await recordRepository.addComment(ctx.office.id, { who: ctx.who, role: ctx.designation, time: await timestamp(), text });
}

/* ---------- Live meeting ---------- */
export async function setLive(patch: Partial<LiveSession>, ctx: Context) {
  await requireLive(ctx);
  await meetingRepository.setLive(ctx.office.id, patch);
}
export const getLive = (ctx: Context) => meetingRepository.live(ctx.office.id);
export async function addLiveNote(n: { item: number; label: string; text: string }, ctx: Context) {
  await requireLive(ctx);
  await auditRepository.add(ctx.office.id, { at: await timestamp(), who: ctx.who, what: `${n.label}: ${n.text}`, target: `Meeting #${ctx.office.nextNo} · item ${n.item}` });
}
