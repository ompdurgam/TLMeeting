import "server-only";
import type { z } from "zod";
import { transaction } from "@/server/db/pool";
import type { Context } from "@/server/http/context";
import { ConflictError, ForbiddenError, ValidationError } from "@/server/http/errors";
import { departmentRepository } from "@/server/repositories/departmentRepository";
import { liveRepository } from "@/server/repositories/liveRepository";
import { meetingRepository } from "@/server/repositories/meetingRepository";
import type { liveAccept, liveClip, liveItem, liveLine } from "@/server/validation/schemas";
import { requireLive } from "./sessionService";
import { transcribeVoice } from "./aiService";

async function speaker(id: string, ctx: Context) {
  if (id === "chair") return { name: ctx.office.officer, designation: ctx.office.designation };
  if (id === "") return { name: null, designation: null };
  const d = (await departmentRepository.list(ctx.office.id)).find((x) => x.id === id);
  if (!d) throw new ValidationError("Choose a speaker from this office.");
  return { name: d.hod, designation: d.name };
}
async function notConfidential(ctx: Context) {
  await requireLive(ctx);
  if ((await meetingRepository.live(ctx.office.id)).confidential) throw new ConflictError("Confidential mode is on. Nothing is recorded.");
}
const language = (text: string) => (/[\u0900-\u097f]/.test(text) ? ("HI" as const) : ("EN" as const));

async function activeAgenda(ctx: Context): Promise<{ agendaNo?: number; agendaTitle?: string }> {
  const [live, agendas] = await Promise.all([meetingRepository.live(ctx.office.id), meetingRepository.agendas(ctx.office.id)]);
  const item = (agendas[ctx.office.nextNo] ?? []).find((a) => a.no === live.item);
  return item ? { agendaNo: item.no, agendaTitle: item.title } : {};
}

/** A line typed by the section, with or without a recording. */
export async function addLine(input: z.infer<typeof liveLine>, ctx: Context) {
  await notConfidential(ctx);
  await liveRepository.addLine(ctx.office.id, { at: input.at, ...(await speaker(input.speaker, ctx)), text: input.text, lang: language(input.text), ...(await activeAgenda(ctx)) });
}

/** A few seconds of the meeting, transcribed and added. The audio itself is not kept. */
export async function addClip(input: z.infer<typeof liveClip>, ctx: Context) {
  await notConfidential(ctx);
  const text = (await transcribeVoice({ mimeType: input.mimeType, data: input.data }, true)).text;
  if (!text) return { added: false };
  await notConfidential(ctx); // it may have been switched on while this was being transcribed
  await liveRepository.addLine(ctx.office.id, { at: input.at, ...(await speaker(input.speaker, ctx)), text, lang: language(text), ...(await activeAgenda(ctx)) });
  return { added: true };
}

/** A decision or action point the section has checked. It goes into the draft when the meeting ends. */
export async function acceptDetection(input: z.infer<typeof liveAccept>, ctx: Context) {
  await requireLive(ctx);
  if (input.dept && !(await departmentRepository.list(ctx.office.id)).some((d) => d.id === input.dept)) throw new ForbiddenError("This department is outside the office.");
  await transaction((db) => liveRepository.acceptDetection(ctx.office.id, input, db));
}

/** An item raised during the meeting, put after the current one. */
export async function addItem(input: z.infer<typeof liveItem>, ctx: Context) {
  await requireLive(ctx);
  if (!(await departmentRepository.list(ctx.office.id)).some((d) => d.id === input.dept)) throw new ForbiddenError("This department is outside the office.");
  await transaction((db) => meetingRepository.insertItem(ctx.office.id, ctx.office.nextNo, input.after, input, db));
}
