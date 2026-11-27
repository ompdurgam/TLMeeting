import { route } from "@/server/http/route";
import { auditRepository } from "@/server/repositories/auditRepository";
import { settingsRepository } from "@/server/repositories/settingsRepository";
import { timestamp } from "@/server/services/clock";
import { escalationRules } from "@/server/validation/schemas";

export const PUT = route({ roles: ["chair", "section"], body: escalationRules }, async ({ body, ctx }) => {
  await settingsRepository.set(`escalation:${ctx.office.id}`, body.rules);
  await auditRepository.add(ctx.office.id, { at: await timestamp(), who: ctx.who, what: "Escalation rules saved", target: "Escalation", after: body.rules.map((r) => `${r.name} +${r.when}`).join(", ") });
});
