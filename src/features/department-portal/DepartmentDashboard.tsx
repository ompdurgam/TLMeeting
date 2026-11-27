"use client";

import { useState } from "react";
import { useChange, usePortal } from "@/providers/PortalProvider";
import { api } from "@/lib/apiClient";
import Link from "@/components/ui/AppLink";
import {
  AlertTriangle,
  ArrowUp,
  ArrowUpCircle,
  Bell,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  ListChecks,
  Loader,
  MessageCircle,
  Percent,
  RefreshCw,
  Save,
  Send,
  Upload,
} from "@/components/icons";
import Button, { IconButton } from "@/components/ui/Button";
import { Card, KpiCard, KpiRow, Progress } from "@/components/ui/Card";
import { Countdown, DaysBadge, StatusChip } from "@/components/ui/Chips";
import { Select, Textarea } from "@/components/ui/Form";
import { Alert, Drawer } from "@/components/ui/Overlay";
import { Gauge } from "@/components/charts/Charts";
import { useToast } from "@/providers/ToastProvider";
import type { ActionStatus } from "@/types/domain";
import type { DepartmentItem } from "@/types/portal";
import UpdateBadge from "./UpdateBadge";

const atrStatuses: ActionStatus[] = ["Not Started", "In Progress", "Completed", "No Further Action Required"];

export default function DepartmentDashboard() {
  const {
    next,
    departmentItems: items,
    departments,
    actionPoints,
    extensions,
    notes,
    cutoffIn,
    dept: deptId,
    deptById,
    today,
  } = usePortal();
  const dept = deptById(deptId ?? "");
  const total = actionPoints.length;
  const done = actionPoints.filter((a) => a.stage === "Closed").length;
  const kpis = {
    assigned: String(total),
    inProgress: String(actionPoints.filter((a) => a.status === "In Progress").length),
    overdue: String(actionPoints.filter((a) => a.daysLeft < 0 && a.stage !== "Closed").length),
    completed: String(done),
    compliance: `${total ? Math.round((100 * done) / total) : 0}%`,
    extensions: String(extensions.filter((x) => x.state === "Pending").length),
  };
  const month = today.date.slice(2);
  const [, mm, yyyy] = today.date.split("-").map(Number);
  const monthName = new Date(Date.UTC(yyyy, mm - 1, 1)).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const firstWeekday = new Date(Date.UTC(yyyy, mm - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(yyyy, mm, 0)).getUTCDate();
  const todayDay = Number(today.date.slice(0, 2));
  const deadlines = Object.fromEntries(
    items
      .filter((i) => i.deadline.endsWith(month))
      .map((i) => [Number(i.deadline.slice(0, 2)), i.daysLeft < 0 ? "overdue" : i.daysLeft <= 7 ? "due" : "ok"]),
  );
  const updated = items.filter((i) => i.updated).length;
  const run = useChange();
  const toast = useToast();
  const [editing, setEditing] = useState<DepartmentItem | null>(null);
  const [atrStatus, setAtrStatus] = useState<ActionStatus>("In Progress");
  const [atrRemark, setAtrRemark] = useState("");

  const openQuickAtr = (item: DepartmentItem) => {
    setEditing(item);
    setAtrStatus(atrStatuses.includes(item.status) ? item.status : "In Progress");
    setAtrRemark(item.remark ?? "");
  };

  const saveQuickAtr = async (mode: "draft" | "save") => {
    if (!editing) return;
    const ok = await run(() =>
      api("PUT", `/department-items/${editing.id}`, {
        mode,
        status: atrStatus,
        remark: atrRemark,
      }),
    );
    if (!ok) return;
    toast(mode === "draft" ? `Draft saved for ${editing.id}` : `ATR updated for ${editing.id}`);
    setEditing(null);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-bd bg-surface p-6 shadow-xs">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-t3">Department Workspace</span>
          <h1 className="text-2xl font-bold tracking-tight text-t1 sm:text-3xl">{dept.name}</h1>
          <p className="text-sm text-t2">
            HoD: <span className="font-medium text-t1">{dept.hod}</span> · Nodal officer:{" "}
            <span className="font-medium text-t1">{dept.nodal}</span>
          </p>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-bd bg-subtle/60 px-4 py-3">
          <Gauge value={dept.index} size={96} label="Department performance index" />
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-medium text-t2">Performance Index</span>
            <span className="text-xl font-bold text-t1 tabular-nums">
              Rank {dept.rank} <span className="text-xs font-normal text-t2">of {departments.length}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-st-completed">
              <ArrowUp size={13} aria-hidden /> {dept.trend} places since last meeting
            </span>
          </div>
        </div>
      </header>

      {/* Pre-meeting ATR Alert */}
      <Alert
        tone="warning"
        title={`Submit ATR status updates for TL Meeting #${next.no} (${next.date}) before ${next.cutoff}.`}
        action={
          <Button icon={Upload} href="/dept/updates">
            Submit ATR Updates
          </Button>
        }
      >
        <div className="mt-1 flex max-w-md flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-t1">
              {updated} of {items.length} items updated
            </span>
            {cutoffIn && <Countdown label={`Deadline in ${cutoffIn}`} urgent />}
          </div>
          <Progress value={updated} max={items.length} tone="due" label="Items updated" />
        </div>
      </Alert>

      {/* KPIs */}
      <KpiRow>
        <KpiCard label="Assigned" value={kpis.assigned} icon={ListChecks} href="/actions" />
        <KpiCard label="In Progress" value={kpis.inProgress} icon={Loader} tone="progress" href="/actions" />
        <KpiCard label="Overdue" value={kpis.overdue} icon={AlertTriangle} tone="overdue" href="/actions" />
        <KpiCard label="Completed" value={kpis.completed} icon={CheckCircle2} tone="completed" href="/actions" />
        <KpiCard label="Compliance" value={kpis.compliance} icon={Percent} tone="completed" />
        <KpiCard label="Extension Requests" value={kpis.extensions} icon={CalendarPlus} tone="due" href="/extensions" />
      </KpiRow>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Agenda */}
        <div className="lg:col-span-8">
          <Card
            title="My Agenda for Next TL Meeting"
            subtitle={`TL Meeting #${next.no} · ${next.date} · Your department's items`}
            footer={{ label: "Open full department agenda", href: "/dept/agenda" }}
          >
            <ul className="divide-y divide-bd">
              {items.map((i) => (
                <li key={i.id}>
                  <button
                    type="button"
                    onClick={() => openQuickAtr(i)}
                    className="flex w-full items-center gap-3 py-3 text-left hover:bg-subtle/50 rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-xs font-bold text-primary-700 tabular-nums">
                      {i.agendaNo}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="text-sm font-semibold text-t1 truncate">{i.title}</span>
                      <span className="text-xs text-t2">
                        {i.id} · from {i.source}
                      </span>
                    </div>
                    <UpdateBadge updated={i.updated} />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Calendar & Notifications */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          <Card title={`Deadlines · ${monthName}`}>
            <div className="grid grid-cols-7 gap-1 text-center text-xs" role="group" aria-label={`Deadline calendar, ${monthName}`}>
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => (
                <span key={i} className="py-1 text-[11px] font-semibold text-t3">
                  {d}
                </span>
              ))}
              {[...Array(firstWeekday)].map((_, i) => (
                <span key={`b${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const kind = deadlines[day];
                const dotCls =
                  kind === "overdue"
                    ? "bg-st-overdue"
                    : kind === "due"
                      ? "bg-st-due"
                      : kind === "ok"
                        ? "bg-st-completed"
                        : "";
                return (
                  <span
                    key={day}
                    role="img"
                    aria-label={`${day} ${monthName.split(" ")[0]}${kind ? `, deadline ${kind}` : ""}`}
                    className={`relative flex h-8 flex-col items-center justify-center rounded-lg text-xs tabular-nums ${
                      day === todayDay
                        ? "bg-primary-600 font-bold text-on-primary"
                        : "text-t1 hover:bg-sunken"
                    }`}
                  >
                    {day}
                    {kind && <i className={`mt-0.5 h-1.5 w-1.5 rounded-full ${dotCls}`} />}
                  </span>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-bd pt-3 text-[11px] text-t2">
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2 w-2 rounded-full bg-st-overdue" /> Overdue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2 w-2 rounded-full bg-st-due" /> Due in 7 days
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2 w-2 rounded-full bg-st-completed" /> Upcoming
              </span>
            </div>
          </Card>

          <Card
            title="Recent Notifications"
            actions={<Bell size={16} className="text-t3" aria-hidden />}
            footer={{ label: "All notifications", href: "/notifications" }}
          >
            <ul className="divide-y divide-bd">
              {notes.length === 0 && <li className="text-sm text-t2">No notifications</li>}
              {notes.slice(0, 4).map((n) => {
                const Icon = n.escalation
                  ? ArrowUpCircle
                  : n.title.includes("approved")
                    ? CheckCircle2
                    : MessageCircle;
                return (
                  <li key={n.id} className="flex items-start gap-2.5 py-2.5 first:pt-0 last:pb-0">
                    <span className={`mt-0.5 shrink-0 ${n.escalation ? "text-st-escalated" : "text-primary-600"}`}>
                      <Icon size={16} aria-hidden />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="text-xs font-semibold text-t1">{n.title}</span>
                      <span className="text-xs text-t2 line-clamp-2">{n.body}</span>
                    </div>
                    <span className="shrink-0 text-[11px] text-t3">{n.time}</span>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>

      {/* Action Points Table */}
      <Card title="My Action Points" pad={false} footer={{ label: "All my action points", href: "/actions" }}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-t2">
              <tr>
                <th className="px-4 py-3">Action Point</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bd">
              {items.slice(0, 6).map((i) => (
                <tr key={i.id} className="hover:bg-subtle/60 transition-colors">
                  <td className="px-4 py-3 min-w-56">
                    <Link href={`/actions/${i.id}`} className="group flex flex-col gap-0.5">
                      <span className="font-mono text-[11px] text-t3">{i.id}</span>
                      <span className="font-medium text-t1 group-hover:text-primary-600">{i.title}</span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="tabular-nums text-t1">{i.deadline}</span>
                      <DaysBadge days={i.daysLeft} />
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusChip status={i.status} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <Button size="s" variant="secondary" icon={RefreshCw} onClick={() => openQuickAtr(i)}>
                        Update ATR
                      </Button>
                      <IconButton icon={Upload} label="Upload proof" size={32} href="/dept/updates" />
                      <IconButton icon={CalendarPlus} label="Request extension" size={32} href="/extensions" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="flex items-center gap-1.5 text-xs text-t3">
        <ClipboardList size={13} aria-hidden /> You only see your department&apos;s records.
      </p>

      <Drawer
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.title ?? "Update ATR"}
        subtitle={editing && `${editing.id} · Deadline ${editing.deadline}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              icon={Save}
              disabled={!atrRemark.trim()}
              onClick={() => saveQuickAtr("draft")}
            >
              Save draft
            </Button>
            <Button icon={Send} disabled={!atrRemark.trim()} onClick={() => saveQuickAtr("save")}>
              Save ATR
            </Button>
          </>
        }
      >
        {editing && (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-primary-100 bg-primary-50/50 p-3.5 text-xs">
              <span className="font-semibold text-primary-700">Chair&apos;s instruction</span>
              <p className="mt-1 text-sm text-t1">{editing.instruction}</p>
            </div>
            <Select
              label="Current status"
              required
              options={atrStatuses}
              value={atrStatus}
              onChange={(e) => setAtrStatus(e.target.value as ActionStatus)}
            />
            <Textarea
              label="Action Taken Report (ATR)"
              required
              maxLength={1000}
              value={atrRemark}
              onChange={(e) => setAtrRemark(e.target.value)}
              placeholder="Describe progress with dates, numbers, and field status…"
              helper="Write in English or Hindi. For file proof uploads, use Submit ATR."
            />
          </div>
        )}
      </Drawer>
    </div>
  );
}
