import type { Metadata } from "next";
import DepartmentDashboard from "@/features/department-portal/DepartmentDashboard";

export const metadata: Metadata = { title: "My Dashboard" };

export default function Page() {
  return <DepartmentDashboard />;
}
