import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { currentContext } from "@/server/http/context";
import { loadAdmin } from "@/server/services/adminService";
import AdminConsole, { type AdminSection } from "@/features/admin/AdminConsole";

const titles: Record<AdminSection, string> = {
  users: "Users & Roles",
  offices: "Chair offices",
  departments: "Department master",
  limits: "Time-limit rules",
  templates: "Message templates",
  ai: "AI settings",
  integrations: "Integrations",
  audit: "Audit log",
  health: "System health",
};

const resolve = (slug?: string[]): AdminSection | null => {
  if (!slug || slug.length === 0) return "users";
  if (slug.length > 1) return null;
  return Object.hasOwn(titles, slug[0]) ? (slug[0] as AdminSection) : null;
};

export async function generateMetadata({ params }: { params: Promise<{ section?: string[] }> }): Promise<Metadata> {
  const sec = resolve((await params).section);
  return { title: sec ? `Admin · ${titles[sec]}` : "Admin" };
}

export default async function Page({ params }: { params: Promise<{ section?: string[] }> }) {
  const sec = resolve((await params).section);
  if (!sec) notFound();
  return <AdminConsole section={sec} title={titles[sec]} initial={await loadAdmin(await currentContext())} />;
}
