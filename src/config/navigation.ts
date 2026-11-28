import { Archive, BarChart3, Bell, Building2, CalendarDays, CalendarPlus, ClipboardList, Clock, FileText, Gauge, HeartPulse, KeyRound, Landmark, LayoutDashboard, ListChecks, Mic, Plug, ScrollText, Sparkles, Upload, Users, type AppIcon } from "@/components/icons";
import type { Role } from "@/types/domain";

export type NavItem = {
  label: string; href: string; icon: AppIcon; /** Which count to show */
  badge?: "overdue" | "reviews" | "mine"
};

/** Sidebar for each role, organized around the weekly TL Meeting lifecycle. */
export const nav: Record<Role, NavItem[]> = {
  chair: [
    { label: "Command Center", href: "/chair", icon: LayoutDashboard },
    { label: "Pre-Meeting Brief", href: "/chair/brief", icon: ClipboardList },
    { label: "Live TL Room", href: "/chair/live", icon: Mic },
    { label: "TL Register", href: "/actions", icon: ListChecks, badge: "overdue" },
    { label: "Meetings", href: "/meetings", icon: CalendarDays },
    { label: "Departments", href: "/departments", icon: Building2 },
    { label: "Reports", href: "/reports", icon: BarChart3 },
    { label: "Ask AI", href: "/ask", icon: Sparkles },
    { label: "Archive", href: "/archive", icon: Archive },
  ],
  section: [
    { label: "TL Cycle Home", href: "/section", icon: LayoutDashboard },
    { label: "Participants", href: "/departments", icon: Building2 },
    { label: "Meetings & Agenda", href: "/meetings", icon: CalendarDays },
    { label: "Live TL Console", href: "/live", icon: Mic },
    { label: "Minutes & Review", href: "/review", icon: Sparkles, badge: "reviews" },
    { label: "TL Register", href: "/actions", icon: ListChecks },
    { label: "Notifications", href: "/notifications", icon: Bell },
    { label: "Reports", href: "/reports", icon: BarChart3 },
    { label: "Archive", href: "/archive", icon: Archive },
  ],
  dept: [
    { label: "My TL Tasks", href: "/dept", icon: LayoutDashboard },
    { label: "Next TL Agenda", href: "/dept/agenda", icon: ClipboardList },
    { label: "Action Points", href: "/actions", icon: ListChecks, badge: "mine" },
    { label: "Submit ATR", href: "/dept/updates", icon: Upload },
    { label: "Extensions", href: "/extensions", icon: CalendarPlus },
    { label: "Meetings", href: "/meetings", icon: CalendarDays },
    { label: "Notifications", href: "/notifications", icon: Bell },
  ],
  admin: [
    { label: "Users & Roles", href: "/admin", icon: Users },
    { label: "Chair Offices", href: "/admin/offices", icon: Landmark },
    { label: "Departments", href: "/admin/departments", icon: Building2 },
    { label: "Time-Limit Rules", href: "/admin/limits", icon: Clock },
    { label: "Templates", href: "/admin/templates", icon: FileText },
    { label: "AI Settings", href: "/admin/ai", icon: Sparkles },
    { label: "Integrations", href: "/admin/integrations", icon: Plug },
    { label: "Audit Log", href: "/admin/audit", icon: ScrollText },
    { label: "System Health", href: "/admin/health", icon: HeartPulse },
  ],
};

export const roleIcons: Record<Role, AppIcon> = { chair: Gauge, section: ClipboardList, dept: Building2, admin: KeyRound };
