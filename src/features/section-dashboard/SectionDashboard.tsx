"use client";

import StartMeeting from "@/components/records/StartMeeting";
import { dayNumber } from "@/lib/dates";
import { useChange, usePortal } from "@/providers/PortalProvider";
import { api } from "@/lib/apiClient";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardEdit,
  FileSignature,
  Mic,
  Plus,
  RotateCw,
  Send,
  Sparkles,
} from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, KpiCard, KpiRow, PageHeader } from "@/components/ui/Card";
import { DeptTag, MeetingStatusChip } from "@/components/ui/Chips";
import { Channel, DeliveryStatus, StateDot } from "@/components/ui/Extras";
import { Alert } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";
import Link from "@/components/ui/AppLink";

const pipelineFor = (d: string): [string, string?][] => [
  ["Recording", `${d}, 01:14 PM`],
  ["Transcribing", `${d}, 01:52 PM`],
  ["AI summarising", `${d}, 02:20 PM`],
  ["Ready for review", "Since 02:21 PM"],
  ["Awaiting Chair"],
  ["Issued"],
];

export default function SectionDashboard() {
  const {
    departments,
    rows,
    meetings,
    published,
    proceedings,
    updates: tiles,
    reminders: log,
    next,
    last,
    office,
    content,
    deptById,
    demo,
    today,
  } = usePortal();
  const unchecked = rows.filter((r) => !r.verified).length;
  const others = content.otherReviews ?? [];
  const run = useChange();
  const toast = useToast();
  const [retrying, setRetrying] = useState<number | null>(null);
  const [nudged, setNudged] = useState(false);

  const upcoming = [...meetings, ...published]
    .filter((m) => ["Live", "Processing", "Agenda Published", "Scheduled"].includes(m.status))
    .sort((a, b) => dayNumber(a.date) - dayNumber(b.date));
  const wait = meetings.find((m) => m.no === next.no)?.status === "Processing";
  const [ended, setEnded] = useState(false);
  useEffect(
    () =>
      setEnded(
        new URLSearchParams(window.location.search).get("ended") ===
          String(demo || meetings.find((m) => m.no === next.no)?.status === "Processing" ? next.no : last.no),
      ),
    [demo, meetings, next.no, last.no],
  );
  const pending = tiles.filter((d) => d.state !== "Submitted");
  const submittedCount = tiles.filter((d) => d.state !== "Not submitted").length;
  const reviewing = proceedings === "review";
  const step = proceedings === "review" ? 3 : proceedings === "issued" ? 6 : 4;
  const review = reviewing ? meetings.filter((m) => m.status === "Ready for Review") : [];

  const remind = async (ids: string[]) => {
    const done = await run(() => api<{ sent: number }>("POST", "/messages/remind", { departments: ids }));
    if (done)
      toast(
        done.data.sent === 1
          ? `Reminder sent to ${deptById(ids[0]).short}`
          : `Reminder sent to ${done.data.sent} departments`,
      );
    return done !== null;
  };
  const retry = async (i: number) => {
    setRetrying(i);
    const sent = await run(() => api("POST", `/reminders/${log[i].id}/retry`));
    setRetrying(null);
    if (sent) toast(`Reminder re-sent to ${log[i].officer} by ${log[i].channel}`);
  };

  const cycleSteps = [
    {
      n: 1,
      title: "Collect ATRs",
      meta: `${submittedCount}/${tiles.length} depts submitted`,
      href: "#atr-tracker",
      done: submittedCount === tiles.length,
    },
    {
      n: 2,
      title: "Finalize Agenda",
      meta: next.no > 0 ? `Meeting #${next.no} · ${next.date}` : "No meeting scheduled",
      href: "/meetings/new?step=3",
      done: false,
    },
    {
      n: 3,
      title: "Live TL Console",
      meta: "Record & capture decisions",
      href: "/live",
      done: false,
    },
    {
      n: 4,
      title: "Minutes & Approval",
      meta: reviewing ? `${unchecked} items to verify` : proceedings === "issued" ? "Issued" : "Awaiting Chair",
      href: "/review",
      done: proceedings === "issued",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="TL Meeting Section"
        description={`Supporting ${office.designation}. Manage pre-meeting ATRs, agenda, live recording, and proceedings in one cycle.`}
        actions={
          <>
            <Button variant="secondary" icon={Building2} href="/departments">
              Map Participants
            </Button>
            <Button variant="secondary" icon={Mic} href="/live">
              Open Live Console
            </Button>
            <Button icon={Plus} href="/meetings/new">
              Create TL Meeting
            </Button>
          </>
        }
      />

      {departments.length === 0 && (
        <Alert
          tone="info"
          title="No participants mapped to this office yet"
          action={
            <Button size="s" icon={Building2} href="/departments">
              Map Participants
            </Button>
          }
        >
          Add the departments, directorates, or officer representatives for {office.designation} before scheduling your first TL meeting.
        </Alert>
      )}

      {ended && (
        <Alert
          tone="info"
          title={
            demo
              ? `Meeting #${next.no} ended — processing has started (simulated)`
              : `Meeting #${wait ? next.no : last.no} ended`
          }
          action={
            <Button size="s" href="/review?report=1">
              View Completion Report
            </Button>
          }
        >
          {wait
            ? `It can be reviewed once the proceedings of meeting #${last.no} are issued. Its transcript is kept.`
            : "The completion report (resolved, carry-forward, minutes & orders) is ready."}
        </Alert>
      )}

      {/* 4-Stage Weekly TL Cycle */}
      <section aria-label="Weekly TL Meeting Cycle" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cycleSteps.map((cs) => (
          <Link
            key={cs.n}
            href={cs.href}
            className="group flex items-center gap-3 rounded-xl border border-bd bg-surface p-3.5 shadow-2xs transition-all hover:border-primary-500/50 hover:shadow-md"
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                cs.done ? "bg-st-completed-bg text-st-completed" : "bg-primary-50 text-primary-700"
              }`}
            >
              {cs.done ? <CheckCircle2 size={16} /> : cs.n}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm font-semibold text-t1 group-hover:text-primary-600 transition-colors">
                {cs.title}
              </span>
              <span className="text-xs text-t2 truncate">{cs.meta}</span>
            </div>
            <ArrowRight size={15} className="shrink-0 text-t3 group-hover:text-primary-600" aria-hidden />
          </Link>
        ))}
      </section>

      <KpiRow>
        <KpiCard
          label="Meetings This Month"
          value={String([...meetings, ...published].filter((m) => m.date.slice(3) === today.date.slice(3)).length)}
          icon={CalendarDays}
          href="/meetings"
        />
        <KpiCard
          label="Pending AI Reviews"
          value={String((reviewing ? 1 : 0) + others.length)}
          icon={Sparkles}
          tone="escalated"
          href="/review"
        />
        <KpiCard
          label="Awaiting Chair Sign"
          value={String((proceedings === "approval" ? 1 : 0) + others.length)}
          icon={FileSignature}
          tone="due"
          href="/approval"
        />
        <KpiCard
          label="Reminders Failed Today"
          value={String(log.filter((r) => r.status === "Failed").length)}
          icon={AlertTriangle}
          tone="overdue"
        />
      </KpiRow>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 8 cols */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          <Card title="Upcoming & Active Meetings" footer={{ label: "All meetings", href: "/meetings" }}>
            <div className="divide-y divide-bd">
              {upcoming.map((m) => {
                const monthLabel =
                  ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][
                    Number(m.date.slice(3, 5)) - 1
                  ] ?? "";
                return (
                  <div key={m.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start">
                    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-bd bg-subtle text-center">
                      <span className="text-lg font-bold leading-none text-t1 tabular-nums">{m.date.slice(0, 2)}</span>
                      <span className="mt-0.5 text-[11px] font-semibold uppercase text-t2">{monthLabel}</span>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-t1">
                          #{m.no} · {m.title}
                        </span>
                        <MeetingStatusChip status={m.status} />
                      </div>
                      <span className="text-xs text-t2">
                        {m.time} · {m.venue}
                        {m.vc ? ` + ${m.vc}` : ""} · {m.departments} departments · Chair: {m.chair}
                      </span>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <Button
                          size="s"
                          variant="secondary"
                          icon={ClipboardEdit}
                          href={m.id === next.id ? "/meetings/new?step=3" : `/meetings/${m.id}?tab=agenda`}
                        >
                          {m.id === next.id ? "Edit Agenda" : "View Agenda"}
                        </Button>
                        <Button
                          size="s"
                          variant="secondary"
                          icon={BellRing}
                          onClick={() => remind(departments.map((d) => d.id))}
                        >
                          Send Reminder
                        </Button>
                        {(!demo || m.id === next.id) && <StartMeeting meeting={m} size="s" />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card
            id="atr-tracker"
            title={next.no > 0 ? `Department ATR Tracker · Meeting #${next.no}` : "Department ATR Tracker"}
            subtitle={
              next.no > 0
                ? `${submittedCount} of ${tiles.length} departments sent updates (${tiles.filter((d) => d.state === "Partial").length} partial) · cut-off ${next.cutoff}`
                : "No upcoming TL meeting scheduled"
            }
            actions={
              <Button
                icon={Send}
                size="s"
                variant={nudged ? "secondary" : "primary"}
                disabled={nudged}
                onClick={async () => setNudged(await remind(pending.map((d) => d.dept)))}
              >
                {nudged ? "Reminders sent" : "Remind all pending"}
              </Button>
            }
          >
            <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-t2">
              <span className="inline-flex items-center gap-1.5">
                <StateDot state="Submitted" /> Submitted
              </span>
              <span className="inline-flex items-center gap-1.5">
                <StateDot state="Partial" /> Partial
              </span>
              <span className="inline-flex items-center gap-1.5">
                <StateDot state="Not submitted" /> Not submitted
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
              {tiles.map((u) => {
                const d = deptById(u.dept);
                const canRemind = u.state !== "Submitted";
                const stateCls =
                  u.state === "Submitted"
                    ? "border-st-completed/30 bg-st-completed-bg/40"
                    : u.state === "Partial"
                      ? "border-st-due/30 bg-st-due-bg/40 hover:border-st-due cursor-pointer"
                      : "border-st-overdue/25 bg-st-overdue-bg/35 hover:border-st-overdue cursor-pointer";
                return canRemind ? (
                  <button
                    key={u.dept}
                    type="button"
                    onClick={() => remind([u.dept])}
                    title={`Click to send ATR reminder to ${d.short}`}
                    className={`flex flex-col gap-1 rounded-xl border p-3 text-left transition-all ${stateCls}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <StateDot state={u.state} />
                        <span className="text-xs font-semibold text-t1 truncate">{d.short}</span>
                      </span>
                      <BellRing size={12} className="shrink-0 text-t3" aria-hidden />
                    </div>
                    <span className="text-[11px] text-t2 tabular-nums">
                      {u.state} · {u.done}/{u.total}
                    </span>
                  </button>
                ) : (
                  <div key={u.dept} className={`flex flex-col gap-1 rounded-xl border p-3 ${stateCls}`}>
                    <div className="flex items-center gap-2">
                      <StateDot state={u.state} />
                      <span className="text-xs font-semibold text-t1 truncate">{d.short}</span>
                    </div>
                    <span className="text-[11px] text-t2 tabular-nums">
                      {u.state} · {u.done}/{u.total}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right 4 cols */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          <Card title="AI Review Queue" ai subtitle="Drafts generated from recordings">
            <div className="flex flex-col gap-3">
              {review.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-3 rounded-xl border border-bd bg-subtle/60 p-3">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-semibold text-t1 truncate">
                      #{m.no} · {m.title}
                    </span>
                    <span className="text-xs text-t2">
                      {m.date} · {m.actionPoints} items · {unchecked} unchecked
                    </span>
                  </div>
                  <Button size="s" href="/review">
                    Review
                  </Button>
                </div>
              ))}
              {others.map((o) => (
                <div key={o.title} className="flex items-center justify-between gap-3 rounded-xl border border-bd bg-subtle/60 p-3">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-semibold text-t1 truncate">{o.title}</span>
                    <span className="text-xs text-t2 truncate">{o.note}</span>
                  </div>
                  <Button size="s" variant="secondary" href="/approval">
                    Track
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          <Card title={`Processing · Meeting #${last.no}`} subtitle="Human review is mandatory before Chair approval.">
            <ol className="relative ml-2.5 space-y-4 border-l-2 border-bd pl-5">
              {pipelineFor(last.date.slice(0, 5)).map(([label, time], idx) => {
                const done = idx < step;
                const current = idx === step;
                return (
                  <li key={label} className="relative">
                    <span
                      className={`absolute -left-[27px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                        done
                          ? "border-st-completed bg-st-completed text-on-primary"
                          : current
                            ? "border-primary-600 bg-surface ring-4 ring-primary-100"
                            : "border-bd-strong bg-surface"
                      }`}
                    />
                    <div className="flex flex-col">
                      <span className={`text-sm ${done || current ? "font-semibold text-t1" : "text-t2"}`}>
                        {label}
                      </span>
                      {time && <span className="text-xs text-t3">{time}</span>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>

          <Card title="Departments Needing a Nudge" subtitle="Not submitted or partial ATRs">
            <ul className="divide-y divide-bd">
              {pending.slice(0, 6).map((u) => (
                <li key={u.dept} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                  <DeptTag name={deptById(u.dept).short} color={deptById(u.dept).color} />
                  <span className="text-xs text-t2 tabular-nums">
                    {u.done}/{u.total} items
                  </span>
                  <Button size="s" variant="ghost" onClick={() => remind([u.dept])}>
                    Remind
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {log.length > 0 && (
        <Card
          title="Reminder Delivery Log"
          subtitle="Today · WhatsApp, SMS and email"
          pad={false}
          footer={{ label: "Open notifications centre", href: "/notifications" }}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-t2">
                <tr>
                  <th className="px-4 py-3">Officer</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">Template</th>
                  <th className="px-4 py-3">Sent</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bd">
                {log.map((r, i) => {
                  const d = deptById(r.dept);
                  return (
                    <tr key={i} className="hover:bg-subtle/60 transition-colors">
                      <td className="px-4 py-3 font-semibold text-t1">{r.officer}</td>
                      <td className="px-4 py-3">
                        <DeptTag name={d.short} color={d.color} />
                      </td>
                      <td className="px-4 py-3">
                        <Channel name={r.channel} />
                      </td>
                      <td className="px-4 py-3 text-t2">{r.template}</td>
                      <td className="px-4 py-3 text-t2 tabular-nums">{r.sent}</td>
                      <td className="px-4 py-3">
                        <DeliveryStatus status={r.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {r.status === "Failed" && (
                          <Button
                            size="s"
                            variant="secondary"
                            icon={RotateCw}
                            loading={retrying === i}
                            onClick={() => retry(i)}
                          >
                            Retry
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
