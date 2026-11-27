import "server-only";
import { addDays, clockTime, dayNumber, toIso } from "@/lib/dates";
import { demoMode } from "@/config/env";
import { transaction, type Db } from "@/server/db/pool";
import type { Context } from "@/server/http/context";
import { ConflictError, NotFoundError } from "@/server/http/errors";
import { auditRepository } from "@/server/repositories/auditRepository";
import { departmentRepository } from "@/server/repositories/departmentRepository";
import { liveRepository } from "@/server/repositories/liveRepository";
import { meetingRepository, type MeetingRecord } from "@/server/repositories/meetingRepository";
import { messageRepository } from "@/server/repositories/messageRepository";
import type { OfficeSetup } from "@/server/repositories/officeRepository";
import { recordRepository } from "@/server/repositories/recordRepository";
import { timestamp, today } from "./clock";

type Ids = Pick<OfficeSetup, "id" | "nextNo" | "lastNo">;
const waiting = (m: MeetingRecord) => m.status === "Agenda Published" || m.status === "Scheduled";
/** Earliest first: by date, then time. */
const byTime = (a: MeetingRecord, b: MeetingRecord) => toIso(a.date).localeCompare(toIso(b.date)) || minutes(a.time) - minutes(b.time);
const minutes = (t: string) => {
  const [, h, m, half] = /^(\d+):(\d+) (AM|PM)$/.exec(t) ?? ["", "0", "0", "AM"];
  return ((Number(h) % 12) + (half === "PM" ? 12 : 0)) * 60 + Number(m);
};

/** The meeting an office prepares for: the running one, or else the nearest still to come. */
export async function settleNext<T extends Ids>(office: T): Promise<T> {
  if (demoMode()) return office;
  const { date } = await today();
  const meetings = await meetingRepository.list(office.id);
  const now = meetings.find((m) => m.no === office.nextNo);
  if (now && (now.status === "Live" || now.status === "Processing")) return office;
  const nearest = meetings.filter((m) => waiting(m) && dayNumber(m.date) >= dayNumber(date)).sort(byTime)[0];
  if (!nearest || nearest.no === office.nextNo) return office;
  await transaction((db) => liveRepository.setNext(office.id, nearest.no, db));
  return { ...office, nextNo: nearest.no };
}

/** Nothing is recorded, accepted or ended unless the meeting has been started. */
export async function requireLive(ctx: Context) {
  if (demoMode()) return;
  const m = (await meetingRepository.list(ctx.office.id)).find((x) => x.no === ctx.office.nextNo);
  if (m?.status !== "Live") throw new ConflictError("The meeting is not running. Start it first.");
}

/** Starts a meeting. Another day than the planned one needs a confirmation. */
export async function startMeeting(no: number, confirmed: boolean, ctx: Context) {
  const { id } = ctx.office;
  const [{ date }, at] = await Promise.all([today(), timestamp()]);
  return transaction(async (db) => {
    await meetingRepository.lockOffice(id, db);
    const meetings = await meetingRepository.list(id, db);
    const m = meetings.find((x) => x.no === no);
    if (!m) throw new NotFoundError("This meeting was not found.");
    const running = meetings.find((x) => x.status === "Live");
    if (running) throw new ConflictError(running.no === no ? "This meeting has already started." : `Meeting #${running.no} is running. End it first.`);
    const held = meetings.find((x) => x.status === "Processing");
    if (held) throw new ConflictError(`Meeting #${held.no} is waiting to be processed. Issue the earlier proceedings first.`);
    if (!waiting(m)) throw new ConflictError("This meeting has already been held.");
    if (m.date !== date && !confirmed) throw new ConflictError(`This meeting is planned for ${m.date}. Confirm to start it today.`);
    await liveRepository.start(id, no, ctx.who, db);
    for (const dept of await invited(id, no)) await messageRepository.notify(id, { channel: "Portal", dept, meeting: `#${no}`, title: `Meeting started · TL Meeting #${no}`, body: `${m.title} · ${m.venue}`, date, time: clockTime() }, db);
    await auditRepository.add(id, { at, who: ctx.who, what: "Meeting started", target: `Meeting #${no}`, before: m.status, after: "Live", note: m.date === date ? undefined : `Planned for ${m.date}` }, db);
    return { started: no };
  });
}
async function invited(office: string, no: number) {
  const list = (await meetingRepository.invitees(office))[no];
  return list?.length ? list : (await departmentRepository.list(office)).map((d) => d.id);
}

/**
 * Ends the running meeting. Its transcript becomes the record to review, unless an earlier meeting's
 * proceedings are still open: then it waits, safely kept, until those are issued.
 */
export async function endMeeting(ctx: Context) {
  const { id, nextNo, lastNo } = ctx.office;
  const at = await timestamp();
  return transaction(async (db) => {
    await meetingRepository.lockOffice(id, db);
    const m = (await meetingRepository.list(id, db)).find((x) => x.no === nextNo);
    if (!demoMode() && m?.status !== "Live") throw new ConflictError("The meeting is not running.");
    const pending = await meetingRepository.proceedings(id, lastNo, db);
    const wait = !!pending && pending !== "issued";
    await liveRepository.end(id, nextNo, ctx.who, db);
    await auditRepository.add(id, { at, who: ctx.who, what: "Meeting ended", target: `Meeting #${nextNo}`, before: "Live", after: wait ? "Processing" : "Ready for Review" }, db);
    if (!wait) await toReview(ctx.office, db);
    return { ended: nextNo, waitingFor: wait ? lastNo : null };
  });
}

/** Called when proceedings are issued: a meeting held meanwhile now becomes the one to review. */
export async function reviewWaiting(office: Ids, db: Db) {
  const m = (await meetingRepository.list(office.id, db)).find((x) => x.no === office.nextNo);
  if (m?.status === "Processing") await toReview(office, db);
}

async function toReview({ id, nextNo }: Ids, db: Db) {
  const meetings = await meetingRepository.list(id, db);
  const held = meetings.find((m) => m.no === nextNo)!;
  const { date } = await today();
  const open = meetings.filter((m) => m.no !== nextNo && waiting(m)).sort(byTime);
  let next = (open.find((m) => dayNumber(m.date) >= dayNumber(date)) ?? open[0])?.no;
  if (next === undefined) {
    // An office always has a meeting to prepare for. The Section sets its agenda and may change the day.
    next = await meetingRepository.nextNumber(id, db);
    const day = addDays(date, 7);
    await meetingRepository.create(id, { no: next, title: held.title.replace(/ [–-] .*$/, ""), date: day, time: held.time, chair: held.chair, venue: held.venue, vc: held.vc, vcLink: "", cutoff: `${addDays(day, -2)}, 05:00 PM`, departmentIds: (await departmentRepository.list(id)).map((d) => d.id), agenda: [], status: "Scheduled" }, db);
  }
  const accepted = await liveRepository.accepted(id, db);
  const lines = await recordRepository.live(id);
  await liveRepository.closeMeeting(id, db);
  await recordRepository.replaceDraft(
    id,
    [{ id: "p1", section: "Executive summary", text: `${held.title} was held on ${held.date}. Write the summary here, or use Draft with AI.`, alt: "", confidence: "Low" }],
    accepted.map((d, i) => ({ id: String(i + 1), action: d.content, dept: d.dept_id ?? "", officer: d.officer ?? "", deadline: d.deadline_date && /^\d{2}-\d{2}-\d{4}$/.test(d.deadline_date) ? toIso(d.deadline_date) : "", priority: "Normal", confidence: "High", ts: lines[d.at_line - 1]?.t ?? "00:00:00" })),
    db,
  );
  await liveRepository.toSnippets(id, nextNo, db);
  await meetingRepository.setProceedings(id, nextNo, "review", "Ready for Review", db);
  await liveRepository.moveOn(id, nextNo, next, db);
}
