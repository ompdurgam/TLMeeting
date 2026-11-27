import "server-only";
import { transaction } from "@/server/db/pool";
import type { OfficeSetup } from "@/server/repositories/officeRepository";
import { actionPointRepository } from "@/server/repositories/actionPointRepository";
import { auditRepository } from "@/server/repositories/auditRepository";
import { messageRepository } from "@/server/repositories/messageRepository";
import { settingsRepository } from "@/server/repositories/settingsRepository";
import { clockTime } from "@/lib/dates";
import type { EscalationRule } from "@/types/portal";
import { sampleDate, timestamp, today } from "./clock";

const DEFAULT_RULES = [0, 3, 7, 15];
export async function escalationRules(office: string): Promise<EscalationRule[] | null> {
  return settingsRepository.find<EscalationRule[]>(`escalation:${office}`);
}

/**
 * Once a day for each office: marks items that passed their deadline and raises their escalation level.
 * Runs with the first visit of the day, so no separate scheduler is needed. Sample data is left alone.
 */
export async function runDaily(office: OfficeSetup) {
  if (sampleDate()) return;
  const { date } = await today();
  if (!(await settingsRepository.claim(`daily:${office.id}`, date))) return;
  const days = (await escalationRules(office.id))?.map((r) => r.when) ?? DEFAULT_RULES;
  const at = await timestamp();
  await transaction(async (db) => {
    for (const a of await actionPointRepository.list(office.id, date)) {
      if (a.daysLeft >= 0 || a.stage === "Closed" || a.stage === "Completed Pending Verification") continue;
      const late = -a.daysLeft;
      const level = Math.max(a.escalation, days.reduce((n, d, i) => (late >= Math.max(1, d) ? i + 1 : n), 0));
      const status = level > 1 ? "Escalated" : "Overdue";
      if (level === a.escalation && (a.status === "Overdue" || a.status === "Escalated")) continue;
      await actionPointRepository.escalate(a.id, status, level, db);
      await messageRepository.notify(office.id, { channel: "Portal", dept: a.dept, meeting: a.meeting.split(" ")[0], title: `Escalation Level ${level} · ${a.id}`, body: `${a.title} is ${late} days overdue. Please update immediately.`, date, time: clockTime(), escalation: true }, db);
      await auditRepository.add(office.id, { at, who: "System", what: `Escalated to level ${level}`, target: a.id, before: `${a.status} · level ${a.escalation}`, after: `${status} · level ${level}` }, db);
    }
  });
}
