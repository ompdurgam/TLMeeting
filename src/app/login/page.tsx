import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { demoMode } from "@/config/env";
import LoginView from "@/features/auth/LoginView";
import { readSession } from "@/server/auth/session";
import { workplaces } from "@/server/services/authService";
import { roleInfo } from "@/config/roles";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function Page() {
  if (demoMode()) return <LoginView demo waiting={[]} />;
  const session = await readSession();
  if (session?.assignment) redirect(session.mustChange ? "/account?first=1" : roleInfo[session.assignment.role].home);
  return <LoginView waiting={session ? await workplaces(session.parichay) : []} />;
}
