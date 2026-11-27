import type { Metadata } from "next";
import ActionPointTracker from "@/features/action-points/ActionPointTracker";
import { currentContext } from "@/server/http/context";

export const metadata: Metadata = { title: "Action Points" };

export default async function Page() {
  const { role, dept } = await currentContext();
  return <ActionPointTracker role={role} onlyDept={dept} />;
}
