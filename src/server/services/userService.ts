import "server-only";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { roleInfo } from "@/config/roles";
import { hashPassword, temporaryPassword } from "@/server/auth/password";
import { transaction } from "@/server/db/pool";
import type { Context } from "@/server/http/context";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/server/http/errors";
import { auditRepository } from "@/server/repositories/auditRepository";
import { authRepository } from "@/server/repositories/authRepository";
import { departmentRepository } from "@/server/repositories/departmentRepository";
import { officeRepository } from "@/server/repositories/officeRepository";
import type { departmentEdit, userCreate } from "@/server/validation/schemas";
import { timestamp } from "./clock";

const LABEL = { chair: "Chair", section: "TL Section", dept: "Department Officer", admin: "System Admin" } as const;

/** A new account. The temporary password is returned once and is not stored in a readable form. */
export async function createUser(input: z.infer<typeof userCreate>, ctx: Context) {
  const office = (await officeRepository.list()).find((o) => o.id === input.officeId);
  if (!office) throw new ValidationError("Choose an office.");
  const dept = input.role === "dept" ? (await departmentRepository.list(office.id)).find((d) => d.id === input.dept) : undefined;
  if (input.role === "dept" && !dept) throw new ValidationError("Choose one of this office’s departments.");
  if (await authRepository.account(input.parichay)) throw new ConflictError("This user ID is already taken.");
  const password = temporaryPassword();
  const hash = await hashPassword(password);
  const at = await timestamp();
  await transaction(async (db) => {
    await authRepository.createUser({ parichay: input.parichay, name: input.name, designation: input.designation, roleLabel: LABEL[input.role], email: input.email || null, scope: dept ? null : office.jurisdiction, dept: dept?.id ?? null, hash }, { role: input.role, officeId: office.id, dept: dept?.id ?? null }, db);
    await auditRepository.add(ctx.office.id, { at, who: ctx.who, what: "User created", target: input.parichay, after: `${roleInfo[input.role].label} · ${office.designation}` }, db);
  });
  return { password };
}

export async function resetPassword(parichay: string, ctx: Context) {
  if (!(await authRepository.account(parichay))) throw new NotFoundError("This user was not found.");
  if (parichay === ctx.parichay) throw new ForbiddenError("Change your own password from your profile.");
  const password = temporaryPassword();
  const hash = await hashPassword(password);
  const at = await timestamp();
  await transaction(async (db) => {
    await authRepository.setPassword(parichay, hash, true, db);
    await authRepository.deleteSessions(parichay, null, db);
    await auditRepository.add(ctx.office.id, { at, who: ctx.who, what: "Password reset", target: parichay }, db);
  });
  return { password };
}

const COLOURS = ["health", "school", "finance", "revenue", "rural", "pwd", "water", "home", "agri", "energy", "social", "wcd", "higher", "industries", "labour", "transport", "housing", "forest", "fisheries", "tourism", "it", "cooperation", "food", "planning"];

export async function addDepartment(input: z.infer<typeof departmentEdit>, ctx: Context) {
  const existing = await departmentRepository.list(ctx.office.id);
  if (existing.some((d) => d.name.toLowerCase() === input.name.toLowerCase())) throw new ConflictError("A department with this name already exists.");
  const id = `${ctx.office.id}-${randomUUID().slice(0, 8)}`;
  const at = await timestamp();
  await transaction(async (db) => {
    await departmentRepository.add({ ...input, id, office: ctx.office.id, colour: COLOURS[existing.length % COLOURS.length], order: existing.length }, db);
    await auditRepository.add(ctx.office.id, { at, who: ctx.who, what: "Department added", target: input.name }, db);
  });
  return { id };
}

export async function editDepartment(id: string, input: z.infer<typeof departmentEdit>, ctx: Context) {
  const d = (await departmentRepository.list(ctx.office.id)).find((x) => x.id === id);
  if (!d) throw new NotFoundError("This department was not found.");
  const at = await timestamp();
  await transaction(async (db) => {
    await departmentRepository.edit(id, input, db);
    await auditRepository.add(ctx.office.id, { at, who: ctx.who, what: "Department changed", target: d.name, before: `${d.hod} · ${d.nodal}`, after: `${input.hod} · ${input.nodal}` }, db);
  });
}
