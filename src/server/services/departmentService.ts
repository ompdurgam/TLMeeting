import "server-only";
import type { z } from "zod";
import { transaction } from "@/server/db/pool";
import type { Context } from "@/server/http/context";
import { ConflictError } from "@/server/http/errors";
import { actionPointRepository } from "@/server/repositories/actionPointRepository";
import { auditRepository } from "@/server/repositories/auditRepository";
import type { itemSave, submitUpdates } from "@/server/validation/schemas";
import { applyChange, findForContext } from "./actionPointService";
import { timestamp, today } from "./clock";

/** Keeps a draft, or records the department's latest position on one item. */
export async function saveItem(id: string, input: z.infer<typeof itemSave>, ctx: Context) {
  const [{ date }, at] = await Promise.all([today(), timestamp()]);
  await transaction(async (db) => {
    const ap = await findForContext(id, ctx, date, db);
    if (input.mode === "draft") return actionPointRepository.saveUpdate({ id, draft: true, status: input.status, remark: input.remark, by: ctx.who, at, via: "Portal" }, db);
    if (ap.stage === "Closed") throw new ConflictError("This action point is closed.");
    await applyChange(ap, ctx, "Update saved", { status: input.status, stage: input.status === "Completed" ? "Completed Pending Verification" : undefined }, date, at, db, input.remark);
    await actionPointRepository.saveUpdate({ id, draft: false, status: input.status, remark: input.remark, by: ctx.who, at, via: "Portal" }, db);
    await actionPointRepository.clearDrafts([id], db);
  });
}

/** Sends updates to the Meeting Section, all together. */
export async function submit(input: z.infer<typeof submitUpdates>, ctx: Context) {
  const [{ date }, at] = await Promise.all([today(), timestamp()]);
  await transaction(async (db) => {
    for (const item of input.items) {
      const ap = await findForContext(item.id, ctx, date, db);
      if (ap.stage === "Closed") continue;
      if (input.via === "Mobile")
        await applyChange(ap, ctx, `Updated from mobile: ${item.status}`, { status: item.status, stage: item.status === "Completed" ? "Completed Pending Verification" : undefined }, date, at, db, item.remark);
      await actionPointRepository.saveUpdate({ ...item, draft: false, by: ctx.who, at, via: input.via }, db);
    }
    await actionPointRepository.clearDrafts(input.items.map((i) => i.id), db);
    if (input.via === "Portal") await auditRepository.add(ctx.office.id, { at, who: ctx.who, what: `Submitted ${input.items.length} updates`, target: `Meeting #${ctx.office.nextNo}` }, db);
  });
}
