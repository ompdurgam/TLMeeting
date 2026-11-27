import type { Metadata } from "next";
import ExtensionsView from "@/features/extensions/ExtensionsView";
import { currentContext } from "@/server/http/context";

export const metadata: Metadata = { title: "Extension Requests & Escalation" };

export default async function Page() {
  const { role, dept } = await currentContext();
  return <ExtensionsView role={role} onlyDept={dept} />;
}
