import type { Metadata } from "next";
import Wizard from "@/features/meeting-wizard/MeetingWizard";

export const metadata: Metadata = { title: "Create TL Meeting" };

export default function Page() {
  return <Wizard />;
}
