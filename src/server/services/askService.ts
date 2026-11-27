import "server-only";
import { fromJson } from "@/server/db/pool";
import type { Context } from "@/server/http/context";
import { actionPointRepository } from "@/server/repositories/actionPointRepository";
import { departmentRepository } from "@/server/repositories/departmentRepository";
import { recordRepository } from "@/server/repositories/recordRepository";
import type { AskAnswer } from "@/types/portal";
import { demoMode } from "@/config/env";
import { activeAi, askWithAi } from "./aiService";
import { today } from "./clock";

const STOP = new Set(["what", "which", "pending", "with", "meeting", "instructions", "departments", "department"]);

/** Answers from this office's records only. The AI service answers when one is set up. Otherwise offices with pre-written answers use those; the rest are matched by words. */
export async function answerQuestion(question: string, ctx: Context): Promise<AskAnswer> {
  if (await activeAi()) return askWithAi(question, ctx);
  const id = ctx.office.id;
  const q = question.toLowerCase();
  const rules = await recordRepository.askRules(id);
  if (demoMode() && rules.length) {
    const rule = rules.find((r) => new RegExp(r.pattern, "i").test(q));
    return rule ? fromJson<AskAnswer>(rule.payload) : { kind: "none" };
  }
  if (/2019|archived/.test(q)) return { kind: "unavailable" };

  const [{ date }, departments, decisions] = [await today(), await departmentRepository.list(id), await recordRepository.decisions(id)];
  if (/confidential|गोपनीय/.test(q)) return { kind: "restricted", dept: departments[departments.length - 1].name };
  const dept = (d: string) => departments.find((x) => x.id === d)!;
  const open = (await actionPointRepository.list(id, date)).filter((a) => a.status !== "Completed");
  const words = q.split(/[^a-zऀ-ॿ]+/).filter((w) => w.length > 3 && !STOP.has(w));
  const best = [...departments].sort((a, b) => b.trend - a.trend)[0];
  const hits = /improved|सुधार/.test(q)
    ? open.filter((a) => a.dept === best.id)
    : /overdue|विलंबित/.test(q)
      ? open.filter((a) => a.daysLeft < 0).sort((a, b) => a.daysLeft - b.daysLeft)
      : open.filter((a) => words.some((w) => `${a.title} ${dept(a.dept).name} ${dept(a.dept).short}`.toLowerCase().includes(w)));
  if (!hits.length) return { kind: "none" };

  const speaker = ctx.office.designation;
  const cited = hits.flatMap((a) => {
    const d = decisions.find((x) => x.text === a.lastInstruction);
    const [no, when] = a.meeting.split(" · ");
    return [{ meeting: `TL Meeting ${no}`, date: when, ts: d?.ts ?? "00:00:00", speaker, quote: a.lastInstruction }];
  });
  return {
    kind: "answer",
    text: [`${hits.length} action points match, ${hits.filter((a) => a.daysLeft < 0).length} of them overdue.`, ...hits.map((a) => a.lastInstruction)],
    sources: cited.slice(0, 4),
    related: hits.map(({ id, title, dept, status }) => ({ id, title, dept, status })),
  };
}
