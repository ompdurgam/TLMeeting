"use client";

import StartMeeting from "@/components/records/StartMeeting";
import UpcomingMeetings from "./UpcomingMeetings";
import { useToast } from "@/providers/ToastProvider";
import { api } from "@/lib/apiClient";
import DashboardSkeleton from "./DashboardSkeleton";
import DepartmentDrawer from "./DepartmentDrawer";
import RankTrend from "./RankTrend";
import { useChange, usePortal } from "@/providers/PortalProvider";
import ActionPointDrawer from "@/components/records/ActionPointDrawer";
import Link from "@/components/ui/AppLink";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpCircle,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  FileSignature,
  Landmark,
  ListChecks,
  MapPin,
  Sparkles,
  TrendingUp,
  Video,
} from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, EmptyState, KpiCard, KpiRow, Progress } from "@/components/ui/Card";
import { Countdown, DaysBadge, DeptTag } from "@/components/ui/Chips";
import { Alert, Tabs } from "@/components/ui/Overlay";
import AiCard from "@/components/ui/AiCard";
import { HeatMap, LineChart, MiniIndex, StackedBars } from "@/components/charts/Charts";
import type { Department } from "@/types/domain";

type Portal = ReturnType<typeof usePortal>;
type CritTab = "over30" | "escalated" | "urgent";

const decisionsFor = (w: Portal, escalated: number, oldest: number, requests: number, repeat: number) => [
  {
    icon: FileSignature,
    title: `Approve proceedings #${w.last.no}`,
    note:
      w.proceedings === "review"
        ? "Being verified by the TL Section"
        : w.proceedings === "issued"
          ? "Signed and issued"
          : "Reviewed by TL Section · awaiting eSign",
    href: "/approval",
  },
  {
    icon: CalendarPlus,
    title: `${requests} extension ${requests === 1 ? "request" : "requests"}`,
    note: `${repeat} flagged for repeat extensions`,
    href: "/extensions",
  },
  {
    icon: ArrowUpCircle,
    title: `${escalated} ${escalated === 1 ? "item" : "items"} escalated to you`,
    note: oldest > 0 ? `Oldest is ${oldest} days overdue` : "Review escalated items",
    href: "/actions?view=escalated",
  },
];

export default function ChairDashboard() {
  const { deptById } = usePortal();
  const w = usePortal();
  const { office, departments, actionPoints, insights: aiInsights, next, last, demo, today } = w;
  const nextMeeting = w.meetings.find((m) => m.no === w.next.no);
  const { kpis, kpiSparks, deltas, trend, summary } = w.content;
  const mine = actionPoints.filter((a) => a.status === "Escalated");
  const asked = w.extensions.filter((x) => x.state === "Pending");
  const decisions = decisionsFor(
    w,
    mine.length,
    Math.max(0, ...mine.map((a) => -a.daysLeft)),
    asked.length,
    asked.filter((x) => x.previous >= 2).length,
  );
  const run = useChange();
  const toast = useToast();
  const [refreshing, setRefreshing] = useState(false);
  const refreshInsights = async () => {
    setRefreshing(true);
    const done = await run(() => api("POST", "/insights/refresh"));
    setRefreshing(false);
    if (done) toast("Insights refreshed");
  };
  const [loading, setLoading] = useState(false);
  const [syncBanner, setSyncBanner] = useState(true);
  const [tab, setTab] = useState<CritTab>("over30");
  const [drawer, setDrawer] = useState<Department | null>(null);
  const [ask, setAsk] = useState("");
  const [record, setRecord] = useState<string | null>(null);
  const [none, setNone] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const st = new URLSearchParams(window.location.search).get("state");
    if (st === "loading") setLoading(true);
    if (st === "error") setFailed(true);
    if (st === "empty") setNone(true);
  }, []);
  if (failed) throw new Error("Preview of the error state");

  const critical = useMemo(() => {
    const list = actionPoints.filter((a) =>
      tab === "over30" ? a.daysLeft <= -30 : tab === "escalated" ? a.status === "Escalated" : a.priority === "Urgent",
    );
    return list.sort((a, b) => a.daysLeft - b.daysLeft).slice(0, 8);
  }, [tab, actionPoints]);

  const ranked = [...departments].sort((a, b) => a.rank - b.rank);
  const [allDepts, setAllDepts] = useState(false);
  const edges = ranked.length > 10;
  const shownDepts = allDepts || !edges ? ranked : [...ranked.slice(0, 5), ...ranked.slice(-5)];
  const chartDepts = [...departments].sort((a, b) => b.pending - a.pending).slice(0, 7);

  if (loading) return <DashboardSkeleton />;
  if (none) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-bold text-t1">{`Good morning, ${office.designation}`}</h1>
        <Card>
          <EmptyState
            icon={CalendarClock}
            title="No TL meetings yet"
            text="Once the Meeting Section schedules the first meeting, its brief, pendency and department performance appear here."
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 w-full flex-col gap-4 sm:gap-6">
      {/* 1 · Greeting & Office Context */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-t1 break-words sm:text-3xl">
              {`Good morning, ${office.designation}`}
            </h1>
            <p className="mt-1 text-sm text-t2">
              {today.weekday}, {today.date} · TL Review Command Center
            </p>
          </div>
          <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-xl border border-bd bg-surface px-3.5 py-2 text-xs text-t2 shadow-2xs break-words">
            <Landmark size={15} className="text-primary-600" aria-hidden />
            <span className="font-semibold text-t1">{office.level}</span>
            <span className="text-t3">·</span>
            <span>{office.jurisdiction}</span>
            <span className="hidden sm:inline text-t3">·</span>
            <span className="hidden sm:inline">Reports to: {office.reportsTo}</span>
          </div>
        </div>
      </div>

      {/* 2 · Next TL Meeting Hero */}
      {next.no === 0 ? (
        <section
          aria-labelledby="next-h"
          className="relative overflow-hidden rounded-lg border border-bd border-t-4 border-t-primary-600 bg-surface p-4 sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1.5">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-md bg-subtle px-2.5 py-1 text-xs font-semibold text-t2">
                <CalendarClock size={14} aria-hidden />
                No upcoming TL scheduled
              </span>
              <h2 id="next-h" className="text-xl font-bold tracking-tight text-t1">
                No TL meeting scheduled yet
              </h2>
              <p className="text-sm text-t2">
                Schedule a new TL meeting to publish an agenda and collect department ATR updates.
              </p>
            </div>
            <Button icon={CalendarClock} href="/meetings/new">
              Create TL Meeting
            </Button>
          </div>
        </section>
      ) : (
        <section
          aria-labelledby="next-h"
          className="relative overflow-hidden rounded-lg border border-bd border-t-4 border-t-primary-600 bg-surface p-4 sm:p-6"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">
                  <CalendarClock size={14} aria-hidden />
                  {w.running ? "TL Meeting in progress" : "Next TL Meeting"} · #{next.no}
                </span>
                {!w.running && <Countdown label={next.countdown} />}
              </div>

              <h2 id="next-h" className="text-xl font-bold tracking-tight text-t1 sm:text-2xl">
                {next.day}, {next.date}, {next.time}
              </h2>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-t2 [overflow-wrap:anywhere] sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={15} className="text-primary-600" aria-hidden /> {next.venue}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Video size={15} className="text-primary-600" aria-hidden /> {next.vc || "In person"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ClipboardList size={15} className="text-primary-600" aria-hidden /> {w.agendaTotal} agenda items
                </span>
              </div>

              <div className="mt-1 max-w-md rounded-lg border border-bd bg-subtle p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-t1">
                  <span>Department ATRs received</span>
                  <span className="tabular-nums">
                    <strong>{next.updatesReceived}</strong> / {next.updatesTotal}
                  </span>
                </div>
                <Progress
                  value={next.updatesReceived}
                  max={next.updatesTotal}
                  tone="accent"
                  label="Department updates received"
                />
                <p className="mt-1.5 text-[11px] text-t2">
                  Cut-off {next.cutoff} · {Math.max(0, next.updatesTotal - next.updatesReceived)} departments yet to submit
                </p>
              </div>
            </div>

            <div className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:flex-wrap sm:items-center lg:min-w-56 lg:flex-col lg:items-stretch">
              {nextMeeting && <StartMeeting meeting={nextMeeting} size="l" />}
              <Button variant="ai" icon={Sparkles} href="/chair/brief" size={demo ? "l" : "m"}>
                Open Pre-Meeting Brief
              </Button>
              <Button variant="secondary" icon={ClipboardList} href={`/meetings/${next.id}?tab=agenda`}>
                View Agenda
              </Button>
              {next.vcLink && (
                <Button
                  variant="secondary"
                  icon={Video}
                  onClick={() => window.open(next.vcLink, "_blank", "noopener,noreferrer")}
                >
                  Join VC
                </Button>
              )}
            </div>
          </div>
        </section>
      )}

      <UpcomingMeetings />

      {/* 3 · Decisions Waiting for the Chair */}
      <section aria-label="Waiting for your decision" className="flex flex-col gap-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-t2">
          Action Required by Chair
        </h2>
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {decisions.map((d) => (
            <li key={d.href}>
              <Link
                href={d.href}
                className="group flex items-center gap-3.5 rounded-xl border border-bd bg-surface p-4 shadow-xs transition-all hover:border-primary-500/50 hover:shadow-md"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-500">
                  <d.icon size={19} aria-hidden />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-semibold text-t1 group-hover:text-primary-600 transition-colors">
                    {d.title}
                  </span>
                  <span className="text-xs text-t2 truncate">{d.note}</span>
                </span>
                <ArrowRight size={16} className="shrink-0 text-t3 group-hover:text-primary-600 transition-colors" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 4 · Key Figures */}
      <KpiRow>
        <KpiCard
          label="Total TL Items"
          value={kpis.total}
          icon={ListChecks}
          delta={deltas.total}
          deltaGood
          spark={kpiSparks.total}
          href="/actions"
        />
        <KpiCard
          label="Pending"
          value={kpis.pending}
          icon={ClipboardList}
          tone="progress"
          delta={deltas.pending}
          deltaGood
          spark={trend.pending.slice(-6)}
          href="/actions?view=pending"
        />
        <KpiCard
          label="Overdue"
          value={kpis.overdue}
          icon={AlertTriangle}
          tone="overdue"
          delta={deltas.overdue}
          deltaGood={false}
          spark={trend.overdue.slice(-6)}
          href="/actions?view=overdue"
        />
        <KpiCard
          label="Due This Week"
          value={kpis.dueWeek}
          icon={CalendarClock}
          tone="due"
          delta={deltas.week}
          deltaGood
          spark={kpiSparks.week}
          href="/actions?view=week"
        />
        <KpiCard
          label="Compliance"
          value={kpis.compliance}
          icon={CheckCircle2}
          tone="completed"
          delta={deltas.compliance}
          deltaGood
          spark={kpiSparks.compliance}
          href="/reports"
        />
        <KpiCard
          label="Escalated"
          value={kpis.escalated}
          icon={TrendingUp}
          tone="escalated"
          delta={deltas.escalated}
          deltaGood={false}
          spark={kpiSparks.escalated}
          href="/actions?view=escalated"
        />
      </KpiRow>

      {/* Source-wise TL Pendency (Collectorate / Secretariat breakdown) */}
      <section aria-label="Pendency by reference source" className="flex flex-wrap items-center gap-2.5 rounded-xl border border-bd bg-surface px-4 py-3 shadow-2xs">
        <span className="text-xs font-semibold uppercase tracking-wider text-t3 mr-1">By source:</span>
        {(["TL meeting", "Court case", "VIP reference", "Petition", "Govt letter"] as const).map((src) => {
          const openItems = actionPoints.filter((a) => a.source === src && a.status !== "Completed");
          const overdueCount = openItems.filter((a) => a.daysLeft < 0).length;
          return (
            <Link
              key={src}
              href={`/actions?source=${encodeURIComponent(src)}`}
              className="inline-flex items-center gap-2 rounded-lg border border-bd bg-subtle px-3 py-1.5 text-xs font-medium text-t1 hover:border-primary-500/50 hover:bg-primary-50/50 transition-colors"
            >
              <span>{src}</span>
              <span className="rounded-full bg-surface px-1.5 py-0.5 font-bold text-primary-700 tabular-nums">
                {openItems.length}
              </span>
              {overdueCount > 0 && (
                <span className="rounded-full bg-st-overdue-bg px-1.5 py-0.5 text-[11px] font-semibold text-st-overdue tabular-nums">
                  {overdueCount} overdue
                </span>
              )}
            </Link>
          );
        })}
      </section>

      {/* 5 · Critical Attention + AI Insights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Card
            id="crit"
            title="Critical Attention"
            subtitle="Items needing immediate intervention, oldest first"
            pad={false}
            footer={{ label: "Open full TL Register", href: "/actions?view=overdue" }}
          >
            <div className="px-4 pt-2 sm:px-5">
              <Tabs<CritTab>
                tabs={[
                  {
                    id: "over30",
                    label: "Overdue > 30 days",
                    count: actionPoints.filter((a) => a.daysLeft <= -30).length,
                  },
                  {
                    id: "escalated",
                    label: "Escalated",
                    count: actionPoints.filter((a) => a.status === "Escalated").length,
                  },
                  {
                    id: "urgent",
                    label: "Chair-marked Urgent",
                    count: actionPoints.filter((a) => a.priority === "Urgent").length,
                  },
                ]}
                value={tab}
                onChange={setTab}
              />
            </div>
            {/* Phones: stacked cards instead of a 6-column table that has to be swiped sideways */}
            <ul className="divide-y divide-bd sm:hidden">
              {critical.map((a) => {
                const dept = deptById(a.dept);
                return (
                  <li key={a.id} className="flex flex-col gap-2 px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/actions/${a.id}`} className="group flex min-w-0 flex-col gap-0.5">
                        <span className="font-mono text-[11px] text-t3">{a.id}</span>
                        <span className="text-sm font-medium text-t1 line-clamp-2 break-words group-hover:text-primary-600">
                          {a.title}
                        </span>
                      </Link>
                      <Button size="s" variant="ghost" onClick={() => setRecord(a.id)}>
                        View
                      </Button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <DeptTag name={dept.short} color={dept.color} />
                      <DaysBadge days={a.daysLeft} />
                      <EscalationMini level={a.escalation} />
                    </div>
                    {a.lastInstruction && (
                      <p className="text-xs text-t2 line-clamp-2 break-words">{a.lastInstruction}</p>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-t2">
                  <tr>
                    <th className="px-4 py-3">Action Point</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Overdue</th>
                    <th className="px-4 py-3">Escalation</th>
                    <th className="px-4 py-3">Last Instruction</th>
                    <th className="px-4 py-3 text-right">
                      <span className="sr-only">View</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bd">
                  {critical.map((a) => {
                    const dept = deptById(a.dept);
                    return (
                      <tr key={a.id} className="hover:bg-subtle/60 transition-colors">
                        <td className="px-4 py-3 min-w-44">
                          <Link href={`/actions/${a.id}`} className="group flex flex-col gap-0.5">
                            <span className="font-mono text-[11px] text-t3">{a.id}</span>
                            <span className="font-medium text-t1 line-clamp-2 group-hover:text-primary-600">
                              {a.title}
                            </span>
                          </Link>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <DeptTag name={dept.short} color={dept.color} />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <DaysBadge days={a.daysLeft} />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <EscalationMini level={a.escalation} />
                        </td>
                        <td className="px-4 py-3 text-xs text-t2 min-w-36">
                          <span className="line-clamp-2">{a.lastInstruction}</span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <Button size="s" variant="ghost" onClick={() => setRecord(a.id)}>
                            View
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Card
            id="ai"
            title="AI Insights"
            ai
            subtitle="Patterns across recent TL meetings"
            actions={
              w.ai ? (
                <Button size="s" variant="ghost" icon={Sparkles} loading={refreshing} onClick={refreshInsights}>
                  Refresh
                </Button>
              ) : undefined
            }
          >
            <div className="flex flex-col gap-3">
              {aiInsights.map((i) => (
                <AiCard
                  key={i.kind}
                  kind={i.kind}
                  confidence={i.confidence}
                  dismissLabel
                  editable={false}
                  reviewer={office.designation}
                >
                  <p className="text-sm text-t1">{i.text}</p>
                  <p className="mt-1.5 text-xs text-t2">
                    Sources:{" "}
                    {i.sources.map((x) => (
                      <Link
                        key={x}
                        href={`/meetings/m${x.slice(1)}?tab=transcript`}
                        className="mr-1.5 font-semibold text-primary-600 hover:underline"
                      >
                        {x}
                      </Link>
                    ))}
                  </p>
                  <Link
                    href={
                      i.kind === "Recurring issue"
                        ? w.isState
                          ? "/ask?q=drinking+water"
                          : "/ask?q=overdue"
                        : "/actions?view=overdue"
                    }
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:underline"
                  >
                    {i.cta} <ArrowRight size={13} aria-hidden />
                  </Link>
                </AiCard>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* 6 · Trends */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card title="Pending vs Completed vs Overdue" subtitle="Top departments by pending items">
          <StackedBars
            title="Pending, completed and overdue action points by department"
            series={[
              { label: "Completed", color: "var(--st-completed-fill)" },
              { label: "Pending", color: "var(--st-progress-fill)" },
              { label: "Overdue", color: "var(--st-overdue-fill)" },
            ]}
            rows={chartDepts.map((d) => ({
              label: d.short,
              values: [d.completed, d.pending - d.overdue, d.overdue],
            }))}
            hrefFor={(row) => `/actions?dept=${departments.find((x) => x.short === row)?.id ?? ""}`}
          />
        </Card>
        <Card title="Where Delays Accumulate" subtitle="Pending items by age (days)">
          <HeatMap
            title="Pending action points by department and age"
            cols={["0–15", "16–30", "31–60", "60+"]}
            rows={chartDepts.map((d) => ({ label: d.short, values: d.ageing }))}
          />
        </Card>
        {trend.labels.length > 1 && (
          <Card title="Pending & Overdue Trend" subtitle="Last 12 meetings">
            <LineChart
              title="Pending and overdue action points over the last 12 meetings"
              labels={trend.labels}
              series={[
                { label: "Pending", color: "var(--st-progress-fill)", data: trend.pending },
                { label: "Overdue", color: "var(--st-overdue-fill)", data: trend.overdue },
              ]}
            />
          </Card>
        )}
      </div>

      {w.isState && syncBanner && (
        <Alert
          tone="warning"
          title="Data sync delayed for 2 departments"
          action={
            <Button size="s" variant="ghost" onClick={() => setSyncBanner(false)}>
              Dismiss
            </Button>
          }
        >
          Public Works and Energy last synced at 08:15 AM. Figures for these departments may be up to 2 hours old.
        </Alert>
      )}

      {/* 7 · Department Scorecard */}
      <Card
        id="perf"
        title="Department Performance Scorecard"
        subtitle={
          allDepts || !edges
            ? "Index combines timely closure, ATR discipline and ageing. Click a department for details."
            : `Top 5 and bottom 5 of ${ranked.length}. Click a department for details.`
        }
        actions={
          !edges ? undefined : (
            <Tabs
              variant="segmented"
              value={allDepts ? "all" : "edges"}
              onChange={(v) => setAllDepts(v === "all")}
              tabs={[
                { id: "edges", label: "Top & bottom 5" },
                { id: "all", label: `All ${ranked.length}` },
              ]}
            />
          )
        }
        pad={false}
        footer={{ label: "Full department report", href: "/reports" }}
      >
        {/* Phones: one compact card per department instead of a 10-column table */}
        <ul className="divide-y divide-bd sm:hidden">
          {shownDepts.map((d, i) => (
            <li
              key={d.id}
              className={edges && !allDepts && i === 5 ? "border-t-2 border-dashed border-bd-strong" : ""}
            >
              <button
                type="button"
                onClick={() => setDrawer(d)}
                aria-label={`${d.name}, rank ${d.rank}. Open details`}
                className="flex w-full cursor-pointer flex-col gap-2.5 px-4 py-3 text-left transition-colors hover:bg-primary-50/40"
              >
                <span className="flex items-center gap-3">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-sunken text-xs font-bold text-t1 tabular-nums">
                    {d.rank}
                  </span>
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: d.color }}
                      aria-hidden
                    />
                    <span className="truncate text-sm font-medium text-t1">{d.name}</span>
                  </span>
                  <RankTrend n={d.trend} />
                </span>
                <span className="flex items-center justify-between gap-3">
                  <MiniIndex value={d.index} />
                  <span className="text-xs text-t2 tabular-nums">
                    {Math.round((d.completed / d.total) * 100)}% compliance · {d.avgDays} avg days
                  </span>
                </span>
                <span className="flex justify-between gap-2 text-center text-xs text-t2">
                  <MobileStat label="Total" value={d.total} />
                  <MobileStat label="Completed" value={d.completed} />
                  <MobileStat label="Pending" value={d.pending} />
                  <MobileStat label="Overdue" value={d.overdue} bad={d.overdue >= 10} />
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-t2">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Index</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Completed</th>
                <th className="px-4 py-3 text-right">Pending</th>
                <th className="px-4 py-3 text-right">Overdue</th>
                <th className="px-4 py-3 text-right">Compliance</th>
                <th className="px-4 py-3 text-right" title="Average days to close">
                  Avg days
                </th>
                <th className="px-4 py-3">Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bd">
              {shownDepts.map((d, i) => (
                <tr
                  key={d.id}
                  onClick={() => setDrawer(d)}
                  tabIndex={0}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setDrawer(d))}
                  aria-label={`${d.name}, rank ${d.rank}. Open details`}
                  className={`cursor-pointer hover:bg-primary-50/40 transition-colors ${
                    edges && !allDepts && i === 5 ? "border-t-2 border-dashed border-bd-strong" : ""
                  }`}
                >
                  <td className="px-4 py-3">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-sunken text-xs font-bold text-t1 tabular-nums">
                      {d.rank}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <DeptTag name={d.name} color={d.color} />
                  </td>
                  <td className="px-4 py-3">
                    <MiniIndex value={d.index} />
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{d.total}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{d.completed}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{d.pending}</td>
                  <td
                    className={`px-4 py-3 text-right tabular-nums ${
                      d.overdue >= 10 ? "font-bold text-st-overdue" : ""
                    }`}
                  >
                    {d.overdue}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {Math.round((d.completed / d.total) * 100)}%
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{d.avgDays}</td>
                  <td className="px-4 py-3">
                    <RankTrend n={d.trend} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* 8 · Last Meeting + Ask AI */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {last.no > 0 && (
          <div className="lg:col-span-7">
            <Card
              title={`Last Meeting Summary · #${last.no}`}
              ai
              verifiedBy={`${office.section.officer}, ${today.date}`}
              subtitle={`${last.date} · 2 h 14 min · Chaired by ${office.designation}`}
              footer={{ label: "Open proceedings", href: "/review" }}
            >
              <ul className="mb-4 list-disc space-y-1.5 pl-5 text-sm text-t1">
                {summary.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-6 border-t border-bd pt-4">
                <Stat label="Decisions" value={String(w.isState ? 12 : w.decisions.length)} />
                <Stat label="Action points" value={String(last.actionPoints)} />
                <Stat label="Departments" value={String(last.departments)} />
              </div>
            </Card>
          </div>
        )}

        <div className={last.no > 0 ? "lg:col-span-5" : "lg:col-span-12"}>
          <Card title="Ask AI" subtitle="Answers grounded in approved TL meeting records, with citations.">
            <form
              className="mb-4 flex items-center gap-2 rounded-xl border border-ai-border bg-ai-bg/50 p-2"
              onSubmit={(e) => {
                e.preventDefault();
                window.location.href = `/ask?q=${encodeURIComponent(ask)}`;
              }}
            >
              <Sparkles size={18} className="ml-1.5 shrink-0 text-ai-icon" aria-hidden />
              <input
                value={ask}
                onChange={(e) => setAsk(e.target.value)}
                placeholder="Ask about any past TL meeting…"
                aria-label="Ask AI"
                className="min-w-0 w-full bg-transparent text-sm text-t1 placeholder:text-t3 focus:outline-none"
              />
              <Button type="submit" variant="primary" size="s" iconRight={ArrowRight}>
                Ask
              </Button>
            </form>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-t2">Try asking</span>
              <div className="flex flex-wrap gap-2">
                {w.content.prompts
                  .filter((_, i) => !w.isState || i !== 1)
                  .map((q) => (
                    <Link
                      key={q}
                      href={`/ask?q=${encodeURIComponent(q)}`}
                      className="rounded-lg border border-bd bg-subtle px-2.5 py-1.5 text-xs text-t1 hover:border-primary-500/40 hover:bg-primary-50/40 transition-colors"
                    >
                      {q}
                    </Link>
                  ))}
              </div>
            </div>
          </Card>
        </div>
      </div>

      <ActionPointDrawer id={record} onClose={() => setRecord(null)} />
      <DepartmentDrawer dept={drawer} onClose={() => setDrawer(null)} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-xl font-bold text-t1 tabular-nums">{value}</span>
      <span className="text-xs text-t2">{label}</span>
    </div>
  );
}

function MobileStat({ label, value, bad }: { label: string; value: number; bad?: boolean }) {
  return (
    <span className="flex flex-1 flex-col rounded-md bg-subtle px-1 py-1.5">
      <span className={`text-sm font-semibold tabular-nums ${bad ? "text-st-overdue" : "text-t1"}`}>{value}</span>
      <span className="text-[11px]">{label}</span>
    </span>
  );
}

function EscalationMini({ level }: { level: number }) {
  const { ladder: escalationLevels } = usePortal().office;
  if (!level) return <span className="text-xs text-t3">None</span>;
  return (
    <span
      className="inline-flex items-center rounded-md bg-st-escalated-bg px-2 py-0.5 text-xs font-semibold text-st-escalated"
      aria-label={`Escalation level ${level}: ${escalationLevels[level - 1]}`}
    >
      L{level} · {escalationLevels[level - 1]}
    </span>
  );
}
