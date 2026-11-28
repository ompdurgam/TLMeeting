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

const LABEL = { chair: "Chair", section: "TL Section", dept: "Department Officer", admin: "Admin" } as const;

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
    await authRepository.createUser({ parichay: input.parichay, name: input.name, designation: input.designation, roleLabel: LABEL[input.role], email: input.email || null, mobile: input.mobile || null, scope: dept ? null : office.jurisdiction, dept: dept?.id ?? null, hash }, { role: input.role, officeId: office.id, dept: dept?.id ?? null }, db);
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

const makeUsernameBase = (short: string, nodal: string, officeId: string) => {
  const raw = (nodal || short || "dept").toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "");
  const officeTag = officeId.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 8);
  const head = /^[a-z]/.test(raw) ? raw : `u.${raw}`;
  const combined = `${head.slice(0, 36)}.${officeTag || "tl"}`.replace(/\.+/g, ".");
  return combined.length >= 3 ? combined.slice(0, 54) : `user.${officeTag || "tl"}`;
};

async function nextAvailableUsername(preferred: string | undefined, short: string, nodal: string, officeId: string) {
  if (preferred) {
    if (await authRepository.account(preferred)) throw new ConflictError("This username is already taken.");
    return preferred;
  }
  const base = makeUsernameBase(short, nodal, officeId);
  let candidate = base;
  for (let n = 1; await authRepository.account(candidate); n++) {
    candidate = `${base.slice(0, 50)}${n}`;
  }
  return candidate;
}

export async function lookupParticipantUser(email?: string, mobile?: string) {
  const match = await authRepository.findByContact(email, mobile);
  return match ? { found: true as const, ...match } : { found: false as const };
}

export async function addDepartment(input: z.infer<typeof departmentEdit>, ctx: Context) {
  const existing = await departmentRepository.list(ctx.office.id);
  if (existing.some((d) => d.name.toLowerCase() === input.name.toLowerCase())) throw new ConflictError("A department with this name already exists.");
  const id = `${ctx.office.id}-${randomUUID().slice(0, 8)}`;
  const at = await timestamp();
  const hasContact = Boolean(input.email || input.mobile || input.username);
  const matched = hasContact ? await authRepository.findByContact(input.email, input.mobile) : null;
  let newUsername: string | undefined;
  let tempPassword: string | undefined;
  let hash: string | undefined;
  if (hasContact && !matched) {
    newUsername = await nextAvailableUsername(input.username || undefined, input.short, input.nodal, ctx.office.id);
    tempPassword = temporaryPassword();
    hash = await hashPassword(tempPassword);
  }
  await transaction(async (db) => {
    await departmentRepository.add({ ...input, id, office: ctx.office.id, colour: COLOURS[existing.length % COLOURS.length], order: existing.length }, db);
    if (matched) {
      await authRepository.ensureAssignment(matched.parichay, "dept", ctx.office.id, id, db);
    } else if (newUsername && hash) {
      await authRepository.createUser(
        {
          parichay: newUsername,
          name: input.nodal || input.hod,
          designation: input.hod,
          roleLabel: LABEL.dept,
          email: input.email || null,
          mobile: input.mobile || null,
          scope: null,
          dept: id,
          hash,
        },
        { role: "dept", officeId: ctx.office.id, dept: id },
        db,
      );
    }
    await auditRepository.add(ctx.office.id, { at, who: ctx.who, what: "Department added", target: input.name }, db);
  });
  return {
    id,
    username: matched?.parichay ?? newUsername,
    password: tempPassword,
    existingUser: matched ? true : newUsername ? false : undefined,
  };
}

export async function editDepartment(id: string, input: z.infer<typeof departmentEdit>, ctx: Context) {
  const d = (await departmentRepository.list(ctx.office.id)).find((x) => x.id === id);
  if (!d) throw new NotFoundError("This department was not found.");
  const at = await timestamp();
  const hasContact = Boolean(input.email || input.mobile || input.username);
  const matched = hasContact ? await authRepository.findByContact(input.email, input.mobile) : null;
  let newUsername: string | undefined;
  let tempPassword: string | undefined;
  let hash: string | undefined;
  if (hasContact && !matched && input.username) {
    newUsername = await nextAvailableUsername(input.username, input.short, input.nodal, ctx.office.id);
    tempPassword = temporaryPassword();
    hash = await hashPassword(tempPassword);
  }
  await transaction(async (db) => {
    await departmentRepository.edit(id, input, db);
    if (matched) {
      await authRepository.ensureAssignment(matched.parichay, "dept", ctx.office.id, id, db);
    } else if (newUsername && hash) {
      await authRepository.createUser(
        {
          parichay: newUsername,
          name: input.nodal || input.hod,
          designation: input.hod,
          roleLabel: LABEL.dept,
          email: input.email || null,
          mobile: input.mobile || null,
          scope: null,
          dept: id,
          hash,
        },
        { role: "dept", officeId: ctx.office.id, dept: id },
        db,
      );
    }
    await auditRepository.add(ctx.office.id, { at, who: ctx.who, what: "Department changed", target: d.name, before: `${d.hod} · ${d.nodal}`, after: `${input.hod} · ${input.nodal}` }, db);
  });
  return {
    username: matched?.parichay ?? newUsername,
    password: tempPassword,
    existingUser: matched ? true : newUsername ? false : undefined,
  };
}
