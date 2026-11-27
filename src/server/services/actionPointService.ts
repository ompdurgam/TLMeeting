import "server-only";
import { transaction, type Db } from "@/server/db/pool";
import type { Context } from "@/server/http/context";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/server/http/errors";
import { actionPointRepository, type ActionPointPatch } from "@/server/repositories/actionPointRepository";
import { attachmentRepository } from "@/server/repositories/attachmentRepository";
import { auditRepository } from "@/server/repositories/auditRepository";
import type { ActionPointChange, BulkChange } from "@/server/validation/schemas";
import { dayNumber } from "@/lib/dates";
import type { ActionStatus, Stage } from "@/types/domain";
import { sampleDate, timestamp, today } from "./clock";

/** The record, if this person may work on it. */
export async function findForContext(id: string, ctx: Context, date: string, db: Db) {
  const ap = await actionPointRepository.find(id, date, db);
  if (!ap) throw new NotFoundError("This action point was not found.");
  if (ap.officeId !== ctx.office.id) throw new ForbiddenError("This action point is outside your jurisdiction.");
  if (ctx.dept && ap.dept !== ctx.dept) throw new ForbiddenError("This action point belongs to another department.");
  return ap;
}
type Found = Awaited<ReturnType<typeof findForContext>>;

/** Changes one record and writes the audit entry with the values before and after. */
export async function applyChange(ap: Found, ctx: Context, what: string, patch: ActionPointPatch, date: string, at: string, db: Db, note?: string) {
  await actionPointRepository.update(ap.id, patch, date, db);
  const onlyDeadline = patch.deadline && !patch.status;
  const before = patch.officer ? ap.officer.name : onlyDeadline ? `due ${ap.deadline}` : `${ap.status} · ${ap.stage}`;
  const after = patch.officer ?? (onlyDeadline ? `due ${patch.deadline}` : `${patch.status ?? ap.status} · ${patch.stage ?? ap.stage}${patch.deadline ? ` · due ${patch.deadline}` : ""}`);
  await auditRepository.add(ctx.office.id, { at, who: ctx.who, what, target: ap.id, before, after, note }, db);
}

const stageFor = (status: ActionStatus): Stage => (status === "Completed" ? "Completed Pending Verification" : "In Progress");
const mayVerify = (ctx: Context) => ctx.role === "section" || ctx.role === "chair";

export async function changeActionPoint(id: string, change: ActionPointChange, ctx: Context) {
  const [{ date }, at] = await Promise.all([today(), timestamp()]);
  await transaction(async (db) => {
    const ap = await findForContext(id, ctx, date, db);
    const apply = (what: string, patch: ActionPointPatch, note?: string) => applyChange(ap, ctx, what, patch, date, at, db, note);
    if (change.action === "comment") return auditRepository.add(ctx.office.id, { at, who: ctx.who, what: "Comment added", target: id, note: change.text }, db);
    if (change.action === "reopen") {
      if (!mayVerify(ctx)) throw new ForbiddenError();
      if (ap.stage !== "Closed") throw new ConflictError("Only a closed action point can be reopened.");
      return apply("Reopened", { status: "In Progress", stage: "Reopened" });
    }
    if (ap.stage === "Closed") throw new ConflictError("This action point is closed. Reopen it first.");
    if (change.action === "close" && ap.stage === "Completed Pending Verification" && !sampleDate() && !(await attachmentRepository.count(id))) throw new ConflictError("Upload proof before closing this action point.");
    switch (change.action) {
      case "status":
        return apply(change.status === "Completed" ? "Marked completed — waiting for verification" : "Status updated", { status: change.status, stage: stageFor(change.status) }, change.remark);
      case "close":
        if (!mayVerify(ctx)) throw new ForbiddenError("Only the Meeting Section or the Chair can close an action point.");
        if (ap.stage !== "Completed Pending Verification") throw new ConflictError("The officer must mark this Completed with proof first.");
        return apply("Evidence verified and closed", { status: "Completed", stage: "Closed" });
      case "escalate": {
        if (ap.escalation >= 4) throw new ConflictError("This is already at the highest level.");
        const level = ap.escalation + 1;
        return apply(`Escalated to level ${level}`, { status: "Escalated", escalation: level });
      }
    }
  });
}

/** Changes several records together: all of them, or none if one fails. */
export async function bulkChange(change: BulkChange, ctx: Context) {
  if (!mayVerify(ctx)) throw new ForbiddenError();
  const [{ date }, at] = await Promise.all([today(), timestamp()]);
  if (change.action === "deadline" && dayNumber(change.deadline) < dayNumber(date)) throw new ValidationError(`Choose a deadline from ${date} onwards.`);
  return transaction(async (db) => {
    let changed = 0;
    for (const id of new Set(change.ids)) {
      const ap = await findForContext(id, ctx, date, db);
      if (change.action === "deadline") await applyChange(ap, ctx, "Deadline changed", { deadline: change.deadline }, date, at, db);
      else if (change.action === "reassign") await applyChange(ap, ctx, "Reassigned", { officer: change.officer }, date, at, db);
      else if (ap.stage === "Completed Pending Verification") await applyChange(ap, ctx, "Verified and closed", { status: "Completed", stage: "Closed" }, date, at, db);
      else continue;
      changed++;
    }
    return { changed };
  });
}

export const findActionPoint = async (id: string) => actionPointRepository.find(id, (await today()).date);
