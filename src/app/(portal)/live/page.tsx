import type { Metadata } from "next";
import LiveRoom from "@/features/live-meeting/LiveRoom";

export const metadata: Metadata = { title: "Live Console" };

export default function Page() {
  return <LiveRoom />;
}
