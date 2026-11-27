import type { Metadata } from "next";
import SectionDashboard from "@/features/section-dashboard/SectionDashboard";

export const metadata: Metadata = { title: "Meeting Section Dashboard" };

export default function Page() {
  return <SectionDashboard />;
}
