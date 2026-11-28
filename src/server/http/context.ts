import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { mayOpen, roleForPath } from "@/config/access";
import { demoMode } from "@/config/env";
import { isRole } from "@/config/roles";
import { readSession } from "@/server/auth/session";
import { adminRepository } from "@/server/repositories/adminRepository";
import { officeRepository, type OfficeSetup } from "@/server/repositories/officeRepository";
import type { Role } from "@/types/domain";
import { ForbiddenError, UnauthenticatedError } from "./errors";

export type Context = {
  role: Role;
  office: OfficeSetup;
  who: string;
  designation: string;
  /** The signed-in account; empty in demo mode */
  parichay: string;
  /** Set for department officers, who only ever see this department */
  dept?: string;
};

/** The person holding a role, for demo mode. The chair and the section staff belong to the office in use. */
export async function personFor(role: Role, office: OfficeSetup): Promise<{ who: string; designation: string; dept?: string }> {
  if (role === "chair") return { who: office.officer, designation: office.designation };
  if (role === "section") return { who: office.section.officer, designation: office.section.designation };
  const u = await adminRepository.demoUser(role);
  return { who: u.name, designation: u.designation, dept: role === "dept" ? (u.dept ?? undefined) : undefined };
}

/** Demo mode only: anyone can be anyone. Role and office come from the address, through the proxy (src/proxy.ts). */
async function demoContext(api: boolean): Promise<Context> {
  const [h, jar] = await Promise.all([headers(), cookies()]);
  const asked = api ? jar.get("tl-role")?.value : h.get("x-role");
  const role: Role = isRole(asked) ? asked : "chair";
  const saved = role === "dept" || role === "admin" ? "cs" : (jar.get("tl-office")?.value ?? "cs");
  const office = await officeRepository.findOrDefault(api ? saved : h.get("x-office"));
  return { role, office, parichay: "", ...(await personFor(role, office)) };
}

/**
 * Who is asking. Read once per request, from the session in the database; nothing the browser claims is used.
 * On a page, someone not signed in goes to sign-in; on the API they get 401.
 */
const resolve = cache(async (apiPath: string | null): Promise<Context> => {
  const api = apiPath !== null;
  if (demoMode()) return demoContext(api);
  // Pages pass through the proxy, which sets this itself. The API does not, so there the header is never read.
  const path = apiPath ?? (await headers()).get("x-path") ?? "";
  const session = await readSession();
  if (!session) {
    if (api) throw new UnauthenticatedError();
    redirect("/login?state=expired");
  }
  if (!session.assignment) {
    if (api) throw new ForbiddenError("Choose an office first.");
    redirect("/login?step=office");
  }
  if (session.mustChange) {
    if (api && path !== "/api/v1/portal") throw new ForbiddenError("Change your temporary password first.");
    if (!api && path !== "/account") redirect("/account?first=1");
  }
  const { role, officeId, dept } = session.assignment;
  if (!api && path !== "/denied") {
    const owner = roleForPath(path);
    if ((owner && owner !== role) || !mayOpen(path, role)) redirect(`/denied?from=${encodeURIComponent(path)}`);
  }
  return { role, office: await officeRepository.findOrDefault(officeId), who: session.name, designation: session.designation, parichay: session.parichay, dept: role === "dept" ? (dept ?? "none") : undefined };
});

export const currentContext = () => resolve(null);
export const apiContext = (path: string) => resolve(path);
