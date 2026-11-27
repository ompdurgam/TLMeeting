import type { Metadata } from "next";
import LiveRoom from "@/features/live-meeting/LiveRoom";

export const metadata: Metadata = { title: "Live meeting" };

export default function Page() {
  return <LiveRoom />;
}
