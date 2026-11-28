import "server-only";
import { env } from "@/config/env";
import { roleInfo } from "@/config/roles";
import { hashPassword, passwordProblem, verifyPassword } from "@/server/auth/password";
import { clientIp, closeOtherSessions, closeSession, openSession, readSession, useAssignment as chooseAssignment } from "@/server/auth/session";
import { AppError, ForbiddenError, UnauthenticatedError, ValidationError } from "@/server/http/errors";
import { auditRepository } from "@/server/repositories/auditRepository";
import { authRepository, type Assignment } from "@/server/repositories/authRepository";
import { departmentRepository } from "@/server/repositories/departmentRepository";
import { officeRepository } from "@/server/repositories/officeRepository";
import type { Workplace } from "@/types/portal";
import { timestamp } from "./clock";

const WRONG = "The user ID or password is not correct.";
const MAX_FROM_ONE_ADDRESS = 30;
// Without a trusted proxy everyone looks like one address, so this only stops a flood. Accounts still lock one by one.
const MAX_FROM_EVERYONE = 1000;

/** Where a person may work, named for them to choose from. */
export async function workplaces(parichay: string): Promise<Workplace[]> {
  const [list, offices] = await Promise.all([authRepository.assignments(parichay), officeRepository.list()]);
  return Promise.all(
    list.flatMap((a) => {
      const office = offices.find((o) => o.id === a.officeId);
      return office ? [describe(a, office)] : [];
    }),
  );
}
async function describe(a: Assignment, office: { id: string; designation: string; org: string; level: string }): Promise<Workplace> {
  if (a.role === "admin") {
    return { id: a.id, role: a.role, title: roleInfo[a.role].label, place: "All Offices", level: "Portal-wide", home: roleInfo[a.role].home };
  }
  const dept = a.dept ? (await departmentRepository.list(office.id)).find((d) => d.id === a.dept)?.name : undefined;
  return { id: a.id, role: a.role, title: dept ? `${roleInfo[a.role].label} · ${dept}` : `${roleInfo[a.role].label} · ${office.designation}`, place: office.org, level: office.level, home: roleInfo[a.role].home };
}

const note = async (who: string, what: string, office: string) => auditRepository.add(office, { at: await timestamp(), who, what, target: "Sign-in", ip: await clientIp() });

/** Checks the password. The reply never says which of the two was wrong. */
export async function signIn(id: string, password: string) {
  const e = env();
  const ip = await clientIp();
  if ((await authRepository.attemptsFrom(ip)) >= (ip === "direct" ? MAX_FROM_EVERYONE : MAX_FROM_ONE_ADDRESS)) throw new AppError(429, "TOO_MANY_REQUESTS", "Too many attempts. Wait 15 minutes and try again.");
  const account = await authRepository.findByLogin(id);
  const parichay = account?.parichay ?? id.trim().toLowerCase();
  const ok = await verifyPassword(password, account?.active ? account.passwordHash : null);
  if (account?.locked) {
    await authRepository.noteAttempt(ip);
    throw new AppError(423, "LOCKED", `This account is locked for up to ${e.LOGIN_LOCK_MINUTES} minutes after too many wrong passwords. Ask the administrator if you need it sooner.`);
  }
  if (!account || !ok) {
    await authRepository.noteAttempt(ip);
    if (account) await authRepository.failed(parichay, e.LOGIN_MAX_ATTEMPTS, e.LOGIN_LOCK_MINUTES);
    throw new UnauthenticatedError(WRONG);
  }
  const places = await workplaces(parichay);
  if (!places.length) throw new ForbiddenError("No office is assigned to this account. Ask the administrator.");
  await closeSession();
  await authRepository.signedIn(parichay);
  await openSession(parichay, places.length === 1 ? places[0].id : null);
  await note(account.name, "Signed in", (await authRepository.assignments(parichay))[0].officeId);
  return { workplaces: places, mustChange: account.mustChange };
}

export async function chooseWorkplace(id: number) {
  const session = await readSession();
  if (!session) throw new UnauthenticatedError();
  const place = (await workplaces(session.parichay)).find((w) => w.id === id);
  if (!place) throw new ForbiddenError("This office is not assigned to you.");
  await chooseAssignment(id);
  return place;
}

export async function signOut() {
  const session = await readSession();
  if (session?.assignment) await note(session.name, "Signed out", session.assignment.officeId);
  await closeSession();
}

/** Asks for the password again before something that cannot be undone. */
export async function confirmPassword(parichay: string, password: string) {
  const account = await authRepository.account(parichay);
  if (account && !account.locked && (await verifyPassword(password, account.passwordHash))) return;
  if (account) await authRepository.failed(parichay, env().LOGIN_MAX_ATTEMPTS, env().LOGIN_LOCK_MINUTES);
  throw new ValidationError("The password is not correct.");
}

export async function changePassword(current: string, next: string) {
  const session = await readSession();
  if (!session) throw new UnauthenticatedError();
  const account = await authRepository.account(session.parichay);
  if (!account || account.locked || !(await verifyPassword(current, account.passwordHash))) {
    if (account) await authRepository.failed(session.parichay, env().LOGIN_MAX_ATTEMPTS, env().LOGIN_LOCK_MINUTES);
    throw new ValidationError("The current password is not correct.");
  }
  if (current === next) throw new ValidationError("Choose a password you are not using now.");
  const problem = passwordProblem(next, session.parichay);
  if (problem) throw new ValidationError(problem);
  await authRepository.setPassword(session.parichay, await hashPassword(next), false);
  await closeOtherSessions(session.parichay);
  if (session.assignment) await note(session.name, "Changed password", session.assignment.officeId);
}
