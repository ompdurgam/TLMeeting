import type { Metadata } from "next";
import NotificationsCentre from "@/features/notifications/NotificationsCentre";
import { currentContext } from "@/server/http/context";

export const metadata: Metadata = { title: "Notifications" };

export default async function Page() {
  const { dept } = await currentContext();
  return <NotificationsCentre onlyDept={dept} />;
}
