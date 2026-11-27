import "server-only";
import type { z } from "zod";
import { dayNumber } from "@/lib/dates";
import { transaction } from "@/server/db/pool";
import type { Context } from "@/server/http/context";
import { ConflictError, NotFoundError, ValidationError } from "@/server/http/errors";
import { extensionRepository } from "@/server/repositories/extensionRepository";
import type { extensionCreate, extensionDecision } from "@/server/validation/schemas";
import { applyChange, findForContext } from "./actionPointService";
import { timestamp, today } from "./clock";

export async function requestExtension(input: z.infer<typeof extensionCreate>, ctx: Context) {
  const [{ date }, at] = await Promise.all([today(), timestamp()]);
  return transaction(async (db) => {
    const ap = await findForContext(input.actionPoint, ctx, date, db);
    if (ap.stage === "Closed") throw new ConflictError("This action point is closed.");
    if (dayNumber(input.requested) <= Math.max(dayNumber(ap.deadline), dayNumber(date))) throw new ValidationError("The new deadline must be later than the current one and after today.");
    if (await extensionRepository.pending(ctx.office.id, ap.id, db)) throw new ConflictError("An extension request for this item is already with the Chair.");
    const previous = await extensionRepository.decided(ctx.office.id, ap.id, db);
    const id = await extensionRepository.create(ctx.office.id, ctx.office.code, { ap: ap.id, title: ap.title, dept: ap.dept, current: ap.deadline, requested: input.requested, reason: input.explanation || input.reason, previous }, db);
    await applyChange(ap, ctx, `Extension requested to ${input.requested}`, { status: "Extension Requested" }, date, at, db, input.explanation || input.reason);
    return { id };
  });
}

/** Only the Chair decides. Approval moves the deadline. */
export async function decideExtension(id: string, input: z.infer<typeof extensionDecision>, ctx: Context) {
  const [{ date }, at] = await Promise.all([today(), timestamp()]);
  await transaction(async (db) => {
    const req = await extensionRepository.find(ctx.office.id, id, db);
    if (!req) throw new NotFoundError("This extension request was not found.");
    if (req.state !== "Pending") throw new ConflictError("This request has already been decided.");
    const deadline = input.deadline ?? req.requested;
    if (input.state === "Approved" && dayNumber(deadline) < dayNumber(date)) throw new ValidationError(`Choose a deadline from ${date} onwards.`);
    const ap = await findForContext(req.ap, ctx, date, db);
    await extensionRepository.decide(id, input.state, db);
    await applyChange(ap, ctx, `Extension ${input.state.toLowerCase()}`, input.state === "Approved" ? { status: "Extension Approved", deadline } : {}, date, at, db);
  });
}
