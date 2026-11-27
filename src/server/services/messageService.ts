import "server-only";
import type { z } from "zod";
import { transaction } from "@/server/db/pool";
import type { Context } from "@/server/http/context";
import { ForbiddenError, NotFoundError } from "@/server/http/errors";
import { actionPointRepository } from "@/server/repositories/actionPointRepository";
import { auditRepository } from "@/server/repositories/auditRepository";
import { departmentRepository } from "@/server/repositories/departmentRepository";
import { messageRepository } from "@/server/repositories/messageRepository";
import type { remind } from "@/server/validation/schemas";
import { clockTime } from "@/lib/dates";
import { timestamp, today } from "./clock";

export const markNotificationsRead = (ctx: Context, id?: number) => messageRepository.markRead(ctx.office.id, ctx.dept, id);

async function again(changed: number) {
  if (!changed) throw new NotFoundError();
}
export const retryNotification = async (id: number, ctx: Context) => again(await messageRepository.setNotificationStatus(ctx.office.id, id, "Sent"));
export const retryReminder = async (id: number, ctx: Context) => again(await messageRepository.setReminderStatus(ctx.office.id, id, "Sent"));

/**
 * Reminds departments, about action points or the next meeting. They see it in the portal at once.
 * A WhatsApp copy waits in the outbox until a message gateway is connected.
 */
export async function sendReminder(input: z.infer<typeof remind>, ctx: Context) {
  const [{ date }, at] = await Promise.all([today(), timestamp()]);
  const office = ctx.office;
  const departments = await departmentRepository.list(office.id);
  const own = new Set(departments.map((d) => d.id));
  const points = (await actionPointRepository.list(office.id, date)).filter((a) => input.actionPoints?.includes(a.id));
  const wanted = input.departments ?? [];
  if (wanted.some((d) => !own.has(d)) || points.length !== (input.actionPoints?.length ?? 0)) throw new ForbiddenError("Something outside this office was selected.");
  const messages = [
    ...points.map((a) => ({ dept: a.dept, meeting: a.meeting.split(" ")[0], title: `Reminder · ${a.id}`, body: input.text ?? `${a.title}. Deadline ${a.deadline}. Please update the status.` })),
    ...wanted.map((d) => ({ dept: d, meeting: `#${office.nextNo}`, title: input.text ? `Message from ${office.designation}` : `Reminder · TL Meeting #${office.nextNo}`, body: input.text ?? "Please submit your updates before the cut-off." })),
  ];
  await transaction(async (db) => {
    for (const m of messages) {
      await messageRepository.notify(office.id, { ...m, channel: "Portal", date, time: clockTime() }, db);
      await messageRepository.queue(office.id, { ...m, channel: "WhatsApp", by: ctx.who }, db);
    }
    await auditRepository.add(office.id, { at, who: ctx.who, what: input.text ? "Message sent" : "Reminder sent", target: points.length === 1 ? points[0].id : `${messages.length} recipients`, note: input.text }, db);
  });
  return { sent: messages.length };
}
