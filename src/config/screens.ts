/** Every screen in the product spec and where it lives. */
export type ScreenEntry = { code: string; title: string; href: string; role?: string };

export const screenIndex: ScreenEntry[] = [
  { code: "S01", title: "Government Login", href: "/login" },
  { code: "S02", title: "Chair Dashboard", href: "/chair", role: "Chair" },
  { code: "S03", title: "Pre-Meeting Brief", href: "/chair/brief", role: "Chair" },
  { code: "S04", title: "Meeting Section Dashboard", href: "/section", role: "Meeting Section" },
  { code: "S05", title: "Meetings List and Calendar", href: "/meetings?as=section", role: "Meeting Section" },
  { code: "S06", title: "Create Meeting Wizard", href: "/meetings/new", role: "Meeting Section" },
  { code: "S07", title: "Department Pre-Meeting Updates", href: "/dept/updates", role: "Department Officer" },
  { code: "S08", title: "Live Meeting Console", href: "/live", role: "Meeting Section" },
  { code: "S09", title: "Hall LED Display", href: "/display/hall" },
  { code: "S10", title: "Waiting Lounge Display", href: "/display/lounge" },
  { code: "S11", title: "AI Minutes Review", href: "/review", role: "Meeting Section" },
  { code: "S12", title: "Chair Approval and Issue", href: "/approval", role: "Chair" },
  { code: "S13", title: "Action Points Tracker", href: "/actions?as=section", role: "Meeting Section" },
  { code: "S14", title: "Action Point Detail", href: "/actions/AP-2026-0871?as=section", role: "Meeting Section" },
  { code: "S15", title: "Extension and Escalation", href: "/extensions?as=chair", role: "Chair" },
  { code: "S16", title: "Department Dashboard", href: "/dept", role: "Department Officer" },
  { code: "S17", title: "My Agenda", href: "/dept/agenda", role: "Department Officer" },
  { code: "S18", title: "Ask AI", href: "/ask?as=chair", role: "Chair" },
  { code: "S19", title: "Meeting Archive", href: "/archive?as=chair", role: "Chair" },
  { code: "—", title: "Meeting Workspace", href: "/meetings/m41?as=section", role: "Meeting Section" },
  { code: "S20", title: "Reports & Analytics", href: "/reports?as=chair", role: "Chair" },
  { code: "S21", title: "Notifications Centre", href: "/notifications?as=section", role: "Meeting Section" },
  { code: "S22", title: "Admin Settings", href: "/admin", role: "System Admin" },
  { code: "M01–M09", title: "Mobile app", href: "/m", role: "Department Officer" },
];
