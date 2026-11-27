import type { Metadata } from "next";
import Reports from "@/features/reports/ReportsView";

export const metadata: Metadata = { title: "Reports & Analytics" };

export default function Page() {
  return <Reports />;
}
