import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { env } from "@/config/env";
import { SESSION_COOKIE } from "@/config/session";
import { authRepository } from "@/server/repositories/authRepository";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function clientIp() {
  const h = await headers();
  // Trust the proxy's header only when the portal is set up behind one
  return (env().TRUST_PROXY === "true" ? h.get("x-forwarded-for")?.split(",")[0].trim() : null)?.slice(0, 45) ?? "direct";
}

/** Signs in: a fresh random token every time, so an old one can never be reused. */
export async function openSession(parichay: string, assignmentId: number | null) {
  const token = randomBytes(32).toString("base64url");
  const e = env();
  await authRepository.createSession({ tokenHash: hash(token), parichay, assignmentId, hours: e.SESSION_MAX_HOURS, ip: await clientIp(), agent: ((await headers()).get("user-agent") ?? "").slice(0, 255) });
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: e.APP_URL.startsWith("https://"), path: "/", maxAge: e.SESSION_MAX_HOURS * 3600 });
}

const tokenHash = async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token && /^[\w-]{43}$/.test(token) ? hash(token) : null;
};

export async function readSession() {
  const h = await tokenHash();
  return h ? authRepository.session(h, env().SESSION_IDLE_MINUTES) : null;
}
export async function useAssignment(id: number) {
  const h = await tokenHash();
  if (h) await authRepository.setAssignment(h, id);
}
export async function closeSession() {
  const h = await tokenHash();
  if (h) await authRepository.deleteSession(h);
  (await cookies()).delete(SESSION_COOKIE);
}
/** Every other place this person is signed in. */
export async function closeOtherSessions(parichay: string) {
  await authRepository.deleteSessions(parichay, await tokenHash());
}
