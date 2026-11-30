import "server-only";
import type { z } from "zod";
import { demoMode } from "@/config/env";
import { bhashiniConfigured } from "@/server/integrations/bhashini";
import { attachmentRepository } from "@/server/repositories/attachmentRepository";
import { authRepository } from "@/server/repositories/authRepository";
import { transaction } from "@/server/db/pool";
import type { Context } from "@/server/http/context";
import { ConflictError, ForbiddenError, NotFoundError } from "@/server/http/errors";
import { hashPassword, temporaryPassword } from "@/server/auth/password";
import { aiProvider } from "@/server/integrations/ai";
import { adminRepository } from "@/server/repositories/adminRepository";
import { auditRepository } from "@/server/repositories/auditRepository";
import { departmentRepository } from "@/server/repositories/departmentRepository";
import { holidayRepository } from "@/server/repositories/holidayRepository";
import { officeRepository } from "@/server/repositories/officeRepository";
import { settingsRepository } from "@/server/repositories/settingsRepository";
import type { chairAuthorise } from "@/server/validation/schemas";
import type { AdminData, AiSettings } from "@/types/portal";
import { timestamp } from "./clock";

export async function loadAdmin(ctx: Context): Promise<AdminData> {
  const [users, offices, counts, authorised, departments, departmentNames, templates, limits, audit, ai, templateSample, sessions, queued, storedBytes] = await Promise.all([
    adminRepository.users(),
    officeRepository.list(),
    departmentRepository.counts(),
    adminRepository.authorisations(),
    departmentRepository.list(ctx.office.id),
    departmentRepository.names(),
    adminRepository.templates(),
    adminRepository.limits(),
    auditRepository.list(ctx.office.id, { samples: demoMode(), limit: 1000 }),
    settingsRepository.get<AiSettings>("ai"),
    settingsRepository.find<Record<string, string>>("templateSample"),
    adminRepository.activeSessions(),
    adminRepository.queuedMessages(),
    attachmentRepository.totalBytes(),
  ]);
  const provider = aiProvider();
  const rows = offices.map((o) => ({ key: o.id, designation: o.designation, officer: o.officer, level: o.level, jurisdiction: o.jurisdiction, reportsTo: o.reportsTo, departments: Number(counts.find((c) => c.office === o.id)?.n ?? 0) }));
  const holidaysRead = await holidayRepository.fetchedAt(new Date().getFullYear()).catch(() => ({ at: null }));
  const places = await Promise.all(offices.map(async (o) => ({ id: o.id, designation: o.designation, departments: (await departmentRepository.list(o.id)).map(({ id, name }) => ({ id, name })) })));
  // Only what is really connected. Gateways that need an agreement are listed as not connected.
  const integrations = [
    { name: "Database", desc: "MySQL, where every record is kept", connected: true, note: "Answering" },
    { name: "AI service", desc: "Ask AI, drafts, insights and transcription", connected: provider.configured, note: provider.configured ? `${provider.label} · ${provider.model}` : "Add the AI settings on the server" },
    { name: "Bhashini", desc: "Hindi for text outside the glossary", connected: bhashiniConfigured(), note: bhashiniConfigured() ? "Key set" : "Add the Bhashini key on the server" },
    { name: "Holiday calendar", desc: "Government of Chhattisgarh holidays from cgstate.gov.in, on the Meetings calendar", connected: !!holidaysRead.at, note: holidaysRead.at ? `Read ${holidaysRead.at} by npm run holidays:sync` : "Not read yet: run npm run holidays:sync on the server" },
    { name: "Parichay", desc: "Government single sign-on", connected: false, note: "Needs NIC onboarding" },
    { name: "WhatsApp and SMS", desc: "Reminders outside the portal", connected: false, note: `${queued} messages waiting` },
    { name: "eSign", desc: "Aadhaar eSign or DSC for proceedings", connected: false, note: "Approval is recorded in the portal" },
    { name: "e-Office", desc: "File numbers and noting", connected: false, note: "File numbers are typed in" },
  ];
  return { aiService: { label: provider.label, model: provider.model, configured: provider.configured }, users, offices: [...rows, ...authorised], places, departments, departmentNames, templates, limits, integrations, audit, ai, templateSample: templateSample ?? {}, health: { upSince: new Date(Date.now() - process.uptime() * 1000).toISOString(), sessions, queued, storedBytes } };
}

const log = async (ctx: Context, what: string, target: string, before?: string, after?: string) => auditRepository.add(ctx.office.id, { at: await timestamp(), who: ctx.who, what, target, before, after });

export async function setUserActive(parichay: string, active: boolean, ctx: Context) {
  if (parichay === ctx.parichay) throw new ForbiddenError("You cannot deactivate your own account.");
  if (!(await adminRepository.setUserActive(parichay, active)) && !(await adminRepository.users()).some((u) => u.parichay === parichay)) throw new NotFoundError("This user was not found.");
  if (!active) await authRepository.deleteSessions(parichay, null); // signed out at once
  await log(ctx, active ? "Reactivated user" : "Deactivated user", parichay, active ? "Inactive" : "Active", active ? "Active" : "Inactive");
}
export async function authoriseChair(input: z.infer<typeof chairAuthorise>, ctx: Context) {
  const at = await timestamp();
  if (input.chairUser && input.sectionUser && input.chairUser.parichay === input.sectionUser.parichay) {
    throw new ConflictError("Chair and TL Manager must have different User IDs.");
  }
  const existing = new Set((await adminRepository.users()).map((u) => u.parichay));
  if (input.chairUser && existing.has(input.chairUser.parichay)) throw new ConflictError(`User ID ${input.chairUser.parichay} is already in use.`);
  if (input.sectionUser && existing.has(input.sectionUser.parichay)) throw new ConflictError(`User ID ${input.sectionUser.parichay} is already in use.`);

  const chairPw = input.chairUser ? temporaryPassword() : "";
  const sectionPw = input.sectionUser ? temporaryPassword() : "";
  const [chairHash, sectionHash] = await Promise.all([
    chairPw ? hashPassword(chairPw) : Promise.resolve(""),
    sectionPw ? hashPassword(sectionPw) : Promise.resolve(""),
  ]);

  const officeId = await transaction(async (db) => {
    const id = await officeRepository.create(
      {
        ...input,
        sectionOfficer: input.sectionUser?.name,
        sectionDesignation: input.sectionUser?.designation,
        parichay: input.chairUser?.parichay,
      },
      db,
    );
    if (input.chairUser) {
      await authRepository.createUser(
        { parichay: input.chairUser.parichay, name: input.chairUser.name, designation: input.chairUser.designation, roleLabel: "Chair", email: input.chairUser.email || null, mobile: input.chairUser.mobile || null, scope: input.jurisdiction, dept: null, hash: chairHash },
        { role: "chair", officeId: id, dept: null },
        db,
      );
    }
    if (input.sectionUser) {
      await authRepository.createUser(
        { parichay: input.sectionUser.parichay, name: input.sectionUser.name, designation: input.sectionUser.designation, roleLabel: "TL Section", email: input.sectionUser.email || null, mobile: input.sectionUser.mobile || null, scope: input.jurisdiction, dept: null, hash: sectionHash },
        { role: "section", officeId: id, dept: null },
        db,
      );
    }
    await auditRepository.add(ctx.office.id, { at, who: ctx.who, what: "TL Office created", target: `${input.designation} · ${input.jurisdiction}`, after: id }, db);
    return id;
  });

  return {
    officeId,
    chair: input.chairUser ? { parichay: input.chairUser.parichay, password: chairPw } : null,
    section: input.sectionUser ? { parichay: input.sectionUser.parichay, password: sectionPw } : null,
  };
}
export async function saveTemplate(id: string, body: string, ctx: Context) {
  const t = await adminRepository.template(id);
  if (!t) throw new NotFoundError("This template was not found.");
  // A changed WhatsApp template needs Meta's approval again
  await adminRepository.saveTemplate(id, body, t.channel === "WhatsApp" && t.body !== body ? "Pending" : t.status);
  await log(ctx, "Updated template", id);
}
export async function saveLimits(limits: { source: string; days: number }[], ctx: Context) {
  await transaction((db) => adminRepository.saveLimits(limits, db));
  await log(ctx, "Time-limit rules saved", "Time limits");
}
export async function saveAiSettings(value: AiSettings, ctx: Context) {
  await settingsRepository.set("ai", value);
  await log(ctx, value.enabled === false ? "AI turned off" : "AI settings saved", "Settings");
}
