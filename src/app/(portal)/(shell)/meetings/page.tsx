import type { Metadata } from "next";
import MeetingsView from "@/features/meetings/MeetingsView";
import { currentContext } from "@/server/http/context";

export const metadata: Metadata = { title: "Meetings" };

export default async function Page() {
  const { role } = await currentContext();
  return <MeetingsView role={role} />;
}
