import type { Metadata } from "next";
import ChairDashboard from "@/features/chair-dashboard/ChairDashboard";

export const metadata: Metadata = { title: "Chair Dashboard" };

export default function Page() {
  return <ChairDashboard />;
}
