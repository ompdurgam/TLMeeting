import type { Metadata } from "next";
import PreMeetingBrief from "@/features/pre-meeting-brief/PreMeetingBrief";

export const metadata: Metadata = { title: "Pre-Meeting Brief" };

export default function Page() {
  return <PreMeetingBrief />;
}
