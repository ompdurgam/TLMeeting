import type { Metadata } from "next";
import DepartmentAgenda from "@/features/department-portal/DepartmentAgenda";

export const metadata: Metadata = { title: "My Agenda" };

export default function Page() {
  return <DepartmentAgenda />;
}
