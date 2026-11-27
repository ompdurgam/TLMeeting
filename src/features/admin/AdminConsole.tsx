"use client";

import { PageHeader } from "@/components/ui/Card";
import { useAdminData } from "@/providers/PortalProvider";
import type { AdminData } from "@/types/portal";
import UsersSection from "./sections/UsersSection";
import OfficesSection from "./sections/OfficesSection";
import DepartmentsSection from "./sections/DepartmentsSection";
import LimitsSection from "./sections/LimitsSection";
import TemplatesSection from "./sections/TemplatesSection";
import AiSection from "./sections/AiSection";
import IntegrationsSection from "./sections/IntegrationsSection";
import AuditSection from "./sections/AuditSection";
import HealthSection from "./sections/HealthSection";

export type AdminSection =
  | "users"
  | "offices"
  | "departments"
  | "limits"
  | "templates"
  | "ai"
  | "integrations"
  | "audit"
  | "health";

const sections: Record<AdminSection, React.ComponentType<{ admin: AdminData }>> = {
  users: UsersSection,
  offices: OfficesSection,
  departments: DepartmentsSection,
  limits: LimitsSection,
  templates: TemplatesSection,
  ai: AiSection,
  integrations: IntegrationsSection,
  audit: AuditSection,
  health: HealthSection,
};

export default function AdminConsole({
  section,
  title,
  initial,
}: {
  section: AdminSection;
  title: string;
  initial: AdminData;
}) {
  const admin = useAdminData(initial);
  const desc: Record<AdminSection, string> = {
    users: "Create accounts, give them an office and reset passwords.",
    offices: "Who may chair TL meetings, at which level, and over which departments.",
    departments: "Names, codes, colours, HoDs and nodal officers.",
    limits: "Default deadlines by source, and how reminders and escalation follow.",
    templates: "WhatsApp, SMS and email templates used for reminders and proceedings.",
    ai: "The AI service, and words it should know.",
    integrations: "What the portal is connected to.",
    audit: "Who did what. Entries cannot be edited in the portal.",
    health: "Sign-ins, waiting messages and storage.",
  };
  const Section = sections[section];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader crumbs={[{ label: "Admin", href: "/admin" }, { label: title }]} title={title} description={desc[section]} />
      <div className="min-w-0">
        <Section admin={admin} />
      </div>
    </div>
  );
}
