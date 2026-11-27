"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  Building2,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Gauge as GaugeIcon,
  Hourglass,
  Layers,
  MessageSquare,
  RefreshCw,
  TrendingUp,
  UserRound,
  type AppIcon,
} from "@/components/icons";
import Button from "@/components/ui/Button";
import { KpiCard, KpiRow, PageHeader } from "@/components/ui/Card";
import { Checkbox, Input, Select } from "@/components/ui/Form";
import { Modal, Tabs } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";
import { usePortal } from "@/providers/PortalProvider";
import ReportBody, { exportReport } from "./ReportBody";

type ReportId =
  | "pendency"
  | "meeting"
  | "ageing"
  | "officer"
  | "source"
  | "index"
  | "effectiveness"
  | "escalation"
  | "extension"
  | "reminder"
  | "closure"
  | "recurring";

const catalogue: { id: ReportId; title: string; desc: string; icon: AppIcon; scheduled?: string }[] = [
  {
    id: "pendency",
    title: "Department-wise pendency",
    desc: "Pending, completed and overdue items per department.",
    icon: Building2,
    scheduled: "Monthly · 1st, 9:00 AM",
  },
  {
    id: "meeting",
    title: "Meeting-wise pendency",
    desc: "Action points created and closed per meeting.",
    icon: CalendarClock,
  },
  {
    id: "ageing",
    title: "Overdue ageing",
    desc: "How long overdue items have been open.",
    icon: Hourglass,
    scheduled: "Weekly · Monday",
  },
  {
    id: "officer",
    title: "Officer-wise performance",
    desc: "Load and timeliness by responsible officer.",
    icon: UserRound,
  },
  {
    id: "source",
    title: "Source-wise pendency",
    desc: "Petitions, court cases, VIP references and letters.",
    icon: Layers,
  },
  {
    id: "index",
    title: "Department Performance Index",
    desc: "Ranking combining closure, update discipline and ageing.",
    icon: GaugeIcon,
  },
  {
    id: "effectiveness",
    title: "Meeting effectiveness",
    desc: "Decisions, closure before next meeting, time per item.",
    icon: TrendingUp,
  },
  {
    id: "escalation",
    title: "Escalation analysis",
    desc: "Items escalated by level and department.",
    icon: BarChart3,
  },
  {
    id: "extension",
    title: "Extension analysis",
    desc: "Requests, approvals and repeat extensions.",
    icon: CalendarPlus,
  },
  {
    id: "reminder",
    title: "Reminder delivery",
    desc: "WhatsApp, SMS and email delivery and read rates.",
    icon: MessageSquare,
  },
  {
    id: "closure",
    title: "Action point closure",
    desc: "Time from completion to verified closure.",
    icon: CheckCircle2,
  },
  {
    id: "recurring",
    title: "Recurring issue analysis",
    desc: "Matters discussed in three or more meetings.",
    icon: RefreshCw,
  },
];

const groups: { title: string; ids: ReportId[] }[] = [
  { title: "Pendency", ids: ["pendency", "meeting", "ageing", "source"] },
  { title: "Performance", ids: ["index", "officer", "effectiveness", "closure"] },
  { title: "Meetings and follow-up", ids: ["escalation", "extension", "reminder", "recurring"] },
];

export default function Reports() {
  const w = usePortal();
  const { demo, departments, office } = w;
  const toast = useToast();
  const [open, setOpen] = useState<ReportId | null>(null);
  const [schedule, setSchedule] = useState(false);
  const [dept, setDept] = useState("All departments");
  const [range, setRange] = useState<"month" | "quarter" | "year">("quarter");

  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get("r") as ReportId | null;
    if (r && catalogue.some((c) => c.id === r)) setOpen(r);
  }, []);

  const report = catalogue.find((c) => c.id === open);

  if (!report) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Reports & Analytics"
          description={
            demo
              ? `Standard reports for ${office.designation} and TL Section. Every report can be exported or scheduled.`
              : `Standard reports for ${office.designation} and TL Section. Every report can be exported.`
          }
        />

        {demo && (
          <KpiRow>
            <KpiCard label="Closure before next meeting" value="64%" tone="completed" delta="▲ 5%" deltaGood />
            <KpiCard label="Average days to close" value="23" tone="neutral" delta="▼ 2" deltaGood />
            <KpiCard label="Reminder read rate" value="81%" tone="progress" />
            <KpiCard label="Items with 2+ extensions" value="9" tone="due" />
          </KpiRow>
        )}

        {groups.map((g) => (
          <section key={g.title} className="flex flex-col gap-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-t2">{g.title}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {g.ids.map((id) => {
                const c = catalogue.find((x) => x.id === id)!;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setOpen(c.id)}
                    className="group flex items-start gap-3.5 rounded-2xl border border-bd bg-surface p-4 text-left shadow-xs transition-all hover:border-primary-500/50 hover:shadow-md cursor-pointer"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 group-hover:bg-primary-600 group-hover:text-on-primary transition-colors">
                      <c.icon size={20} aria-hidden />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="text-sm font-semibold text-t1">{c.title}</span>
                      <span className="text-xs text-t2 leading-relaxed">{c.desc}</span>
                      {demo && c.scheduled && (
                        <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-primary-600">
                          <CalendarClock size={12} aria-hidden /> {c.scheduled}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[{ label: "Reports", href: "/reports" }, { label: report.title }]}
        title={report.title}
        description={report.desc}
        actions={
          <>
            <Button variant="ghost" icon={ArrowLeft} onClick={() => setOpen(null)}>
              All reports
            </Button>
            <Button variant="secondary" icon={FileSpreadsheet} onClick={() => exportReport(w, report.id, dept, range)}>
              Excel
            </Button>
            <Button variant="secondary" icon={Download} onClick={() => window.print()}>
              PDF
            </Button>
            {demo && (
              <Button icon={CalendarClock} onClick={() => setSchedule(true)}>
                Schedule
              </Button>
            )}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <Tabs
          variant="segmented"
          tabs={[
            { id: "month", label: "This month" },
            { id: "quarter", label: "This quarter" },
            { id: "year", label: "This year" },
          ]}
          value={range}
          onChange={setRange}
        />
        <select
          aria-label="Department filter"
          value={dept}
          onChange={(e) => setDept(e.target.value)}
          className="h-9 rounded-lg border border-bd-strong bg-surface px-3 text-xs font-medium text-t1 cursor-pointer"
        >
          {["All departments", ...departments.map((d) => d.name)].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </div>

      <ReportBody id={report.id} dept={dept} range={range} />

      <Modal
        open={schedule}
        onClose={() => setSchedule(false)}
        title={`Schedule · ${report.title}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSchedule(false)}>
              Cancel
            </Button>
            <Button
              icon={CalendarClock}
              onClick={() => {
                setSchedule(false);
                toast(`Scheduled: monthly to ${office.designation} on the 1st at 9:00 AM`);
              }}
            >
              Save schedule
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select label="Frequency" options={["Monthly", "Weekly", "Before every TL meeting", "Daily"]} />
          <Select label="Day" options={["1st of the month", "Last working day", "15th of the month"]} />
          <Input label="Time" type="time" defaultValue="09:00" />
          <Select label="Format" options={["PDF", "Excel", "PDF + Excel"]} />
        </div>
        <div className="flex flex-col gap-2 pt-2">
          <span className="text-xs font-semibold text-t1">Send to</span>
          <Checkbox label={office.designation} defaultChecked />
          <Checkbox label="TL Section (all)" defaultChecked />
          <Checkbox label="All department HoDs (their own department only)" />
        </div>
      </Modal>
    </div>
  );
}
