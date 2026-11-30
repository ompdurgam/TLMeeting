"use client";

import StartMeeting from "@/components/records/StartMeeting";
import { useActionPoints, usePortal } from "@/providers/PortalProvider";
import type { PublishedMeeting } from "@/types/portal";
import Link from "@/components/ui/AppLink";
import { useCallback, useEffect, useState } from "react";
import {
  ClipboardEdit,
  Download,
  FileText,
  Lock,
  MonitorUp,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserX,
} from "@/components/icons";
import ActionPointDrawer from "@/components/records/ActionPointDrawer";
import Button from "@/components/ui/Button";
import { Card, EmptyState, PageHeader, Progress } from "@/components/ui/Card";
import { AiBadge, DaysBadge, DeptTag, MeetingStatusChip, StatusChip } from "@/components/ui/Chips";
import { AudioPlayer, toSec } from "@/components/ui/Flow";
import { Alert, Tabs } from "@/components/ui/Overlay";
import type { Meeting, MeetingStatus, Role } from "@/types/domain";

type Tab =
  | "overview"
  | "agenda"
  | "participants"
  | "live"
  | "transcript"
  | "review"
  | "proceedings"
  | "actions"
  | "audit";

const order: MeetingStatus[] = [
  "Scheduled",
  "Agenda Published",
  "Live",
  "Processing",
  "Ready for Review",
  "Awaiting Chair Approval",
  "Proceedings Issued",
];
const opensAt: Record<Tab, MeetingStatus> = {
  overview: "Scheduled",
  agenda: "Scheduled",
  participants: "Scheduled",
  live: "Agenda Published",
  transcript: "Ready for Review",
  review: "Ready for Review",
  proceedings: "Ready for Review",
  actions: "Ready for Review",
  audit: "Scheduled",
};

export default function MeetingWorkspace({
  meeting,
  created,
  role,
  onlyDept,
}: {
  meeting: Meeting;
  created?: PublishedMeeting;
  role: Role;
  onlyDept?: string;
}) {
  const {
    demo,
    office,
    agenda,
    agendas,
    agendaTotal,
    departments,
    updates: deptUpdates,
    next,
    last,
    lines,
    decisions,
    paras,
    content,
    isState,
    departmentItems,
    audit: log,
    today,
    deptById,
  } = usePortal();
  const reported = departmentItems.filter((i) => i.updated).length;
  const points = useActionPoints(onlyDept);
  const [tab, setTab] = useState<Tab>("overview");
  const [pos, setPos] = useState(0);
  const [q, setQ] = useState("");
  const [speaker, setSpeaker] = useState("All speakers");
  const [open, setOpen] = useState<string | null>(null);
  const seek = useCallback((n: number) => setPos(n), []);

  const status = meeting.status;
  const at = order.indexOf(status);
  const held = at >= order.indexOf("Ready for Review");
  const staff = role === "section" || role === "chair";

  const blocked = (id: Tab): string | undefined => {
    if (onlyDept && (id === "audit" || id === "review" || id === "live"))
      return "Not available to department officers";
    if (id === "live" && !staff) return "For the Chair and the Meeting Section";
    if (id === "live" && demo && meeting.id !== next.id) return `The sample live session is meeting #${next.no}`;
    if (id === "live" && status === "Processing") return "The meeting has ended";
    if (id === "live" && held) return "The meeting has ended";
    if (id === "review" && role !== "section") return "Meeting Section only";
    if (id === "proceedings" && onlyDept && status !== "Proceedings Issued")
      return "Available when proceedings are issued";
    if (id === "audit" && !staff && role !== "admin") return "Not permitted for your role";
    if (at < order.indexOf(opensAt[id])) return `Available once the meeting is ${opensAt[id]}`;
    return undefined;
  };

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const tb = p.get("tab");
    const alias: Record<string, Tab> = { recording: "transcript", attendance: "participants" };
    const wanted = (tb && (alias[tb] ?? tb)) as Tab | null;
    if (wanted && wanted in opensAt) setTab(wanted);
    const ts = p.get("t");
    if (ts && /^\d\d:\d\d:\d\d$/.test(ts)) setPos(toSec(ts));
  }, []);

  useEffect(() => {
    if (tab === "transcript" && pos > 0) document.getElementById("active-line")?.scrollIntoView({ block: "center" });
  }, [tab, pos]);

  const tabs = (
    [
      ["overview", "Overview"],
      ["agenda", "Agenda"],
      ["participants", "Participants"],
      ["live", "Live Console"],
      ["transcript", "Transcript"],
      ["review", "AI Review"],
      ["proceedings", "Proceedings"],
      ["actions", "Action Points"],
      ["audit", "Audit"],
    ] as [Tab, string][]
  ).map(([id, label]) => ({ id, label, disabled: !!blocked(id), why: blocked(id) }));

  const why = blocked(tab);
  const [agendaFilter, setAgendaFilter] = useState("All agendas");
  const rawMeetingAgenda = agendas[meeting.no] ?? created?.agenda ?? (meeting.no === next.no ? agenda : []);
  const agendaRows: { no: number; title: string; dept: string; minutes: number; used?: number; fileNo?: string }[] =
    rawMeetingAgenda.length > 0
      ? rawMeetingAgenda.filter((a) => !onlyDept || a.dept === onlyDept)
      : onlyDept && meeting.no === next.no
        ? departmentItems.map((i) => ({
            no: i.agendaNo,
            title: i.title,
            dept: onlyDept,
            minutes: 6,
            used: undefined as number | undefined,
            fileNo: i.fileNo,
          }))
        : [];

  const ownAgendaNos = new Set(agendaRows.map((a) => a.no));
  const matchAgenda = (l: (typeof lines)[number]): { no: number; title: string } | null => {
    if (l.agendaNo) {
      if (onlyDept && !ownAgendaNos.has(l.agendaNo)) return null;
      return { no: l.agendaNo, title: l.agendaTitle ?? "" };
    }
    const words = l.text.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
    if (!words.length || !agendaRows.length) return null;
    let best: { no: number; title: string; score: number } | null = null;
    for (const a of agendaRows) {
      const hay = `${a.title} ${deptById(a.dept).name}`.toLowerCase();
      const score = words.reduce((s, w) => s + (hay.includes(w) ? 1 : 0), 0);
      if (score > 0 && (!best || score > best.score)) best = { no: a.no, title: a.title, score };
    }
    return best ? { no: best.no, title: best.title } : null;
  };

  const taggedLines = lines
    .map((l) => ({ ...l, matchedAgenda: matchAgenda(l) }))
    .filter((l) => !onlyDept || (l.matchedAgenda !== null && ownAgendaNos.has(l.matchedAgenda.no)));
  const shown = taggedLines.filter(
    (l) =>
      (speaker === "All speakers" || l.who === speaker) &&
      (agendaFilter === "All agendas" || `Agenda #${l.matchedAgenda?.no}` === agendaFilter) &&
      l.text.toLowerCase().includes(q.toLowerCase()),
  );
  const active = pos > 0 ? [...lines].reverse().find((l) => toSec(l.t) <= pos)?.t : undefined;
  const people = departments.filter(
    (d) => (!onlyDept || d.id === onlyDept) && (!created || created.departmentIds.includes(d.id)),
  );
  const mine = decisions.filter((d) => !onlyDept || d.dept === onlyDept);
  const sample = (d: string, time: string, what: string, before: string, after: string) => ({
    at: `${d}, ${time}`,
    who: office.section.officer,
    what,
    before,
    after,
  });
  const audit = [
    ...log
      .filter((a) => a.target.startsWith(`Meeting #${meeting.no}`) || (meeting.id === last.id && a.target.startsWith("AP-")))
      .map((a) => ({ ...a, what: `${a.what} · ${a.target}` })),
    ...(created || !held || !demo
      ? []
      : [
        sample(meeting.date, "01:52 PM", "Recording processed", "Processing", "Ready for Review"),
        sample(meeting.date, "11:02 AM", "Recording started", "Agenda Published", "Live"),
        sample(meeting.date, "09:30 AM", "Agenda published", "Scheduled", "Agenda Published"),
      ]),
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[
          { label: held ? "Meeting Archive" : "Meetings", href: held && !onlyDept ? "/archive" : "/meetings" },
          { label: `#${meeting.no}` },
        ]}
        title={`#${meeting.no} · ${meeting.title}`}
        status={<MeetingStatusChip status={status} />}
        description={`${meeting.date} · ${meeting.time} · ${meeting.venue}${meeting.vc ? ` + ${meeting.vc}` : ""
          } · Chair: ${meeting.chair}`}
        actions={
          staff && !held && status !== "Processing" && (!demo || meeting.id === next.id) ? (
            <>
              {role === "section" && meeting.id === next.id && status !== "Live" && (
                <Button variant="secondary" icon={ClipboardEdit} href="/meetings/new?step=3">
                  Edit agenda
                </Button>
              )}
              <StartMeeting meeting={meeting} />
            </>
          ) : role === "section" && status === "Ready for Review" ? (
            <Button icon={Sparkles} href="/review">
              Review AI draft
            </Button>
          ) : role === "chair" && status === "Awaiting Chair Approval" ? (
            <Button href="/approval">Approve proceedings</Button>
          ) : undefined
        }
      />

      <Tabs<Tab> tabs={tabs} value={tab} onChange={setTab} />

      {why ? (
        <EmptyState icon={Lock} title="Not available here" text={`${why}. The meeting is currently “${status}”.`} />
      ) : (
        <>
          {tab === "overview" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                {held ? (
                  <Card
                    title={onlyDept ? "Decisions for your department" : "Key decisions"}
                    verifiedBy={`${office.section.officer}, ${today.date}`}
                    ai
                  >
                    {mine.length === 0 ? (
                      <div className="flex flex-col gap-3 text-sm text-t2">
                        <p>
                          {onlyDept
                            ? "No separate decisions were recorded for your department in this meeting."
                            : "No key decisions were recorded for this meeting."}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {status === "Proceedings Issued" && (
                            <Button size="s" variant="secondary" onClick={() => setTab("proceedings")}>
                              View meeting summary
                            </Button>
                          )}
                          {points.length > 0 && (
                            <Button size="s" variant="secondary" onClick={() => setTab("actions")}>
                              View action points ({points.length})
                            </Button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <ol className="space-y-3 list-decimal pl-5 text-sm">
                        {mine.map((d, idx) => (
                          <li key={`${d.ts}-${idx}`} className="pl-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <span className="text-t1">{d.text}</span>
                              {d.ts && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPos(toSec(d.ts));
                                    setTab("transcript");
                                  }}
                                  className="shrink-0 font-mono text-xs font-semibold text-primary-600 hover:underline cursor-pointer"
                                >
                                  Source {d.ts}
                                </button>
                              )}
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </Card>
                ) : (
                  <Card title="Preparation">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between text-xs font-medium text-t1">
                        <span>{onlyDept ? "Your updates" : "Department updates received"}</span>
                        <span className="tabular-nums">
                          {created
                            ? `0 / ${onlyDept ? agendaRows.length : created.departments}`
                            : onlyDept
                              ? `${reported} / ${departmentItems.length}`
                              : `${next.updatesReceived} / ${next.updatesTotal}`}
                        </span>
                      </div>
                      <Progress
                        value={created ? 0 : onlyDept ? reported : next.updatesReceived}
                        max={onlyDept ? departmentItems.length : next.updatesTotal}
                        tone="accent"
                        label="Updates received"
                      />
                      <span className="text-xs text-t2">Cut-off {created?.cutoff ?? next.cutoff}</span>
                      {status === "Scheduled" && (
                        <Alert tone="info" title="Agenda not published yet">
                          Departments are notified when the agenda is published.
                        </Alert>
                      )}
                    </div>
                  </Card>
                )}
              </div>

              <div className="lg:col-span-4">
                <Card title="At a glance">
                  <dl className="divide-y divide-bd text-sm">
                    {(held
                      ? [
                        ["Duration", "2 h 14 min"],
                        [
                          "Agenda items",
                          onlyDept
                            ? `${agendaRows.length} for your department`
                            : isState
                              ? "18 of 18 discussed"
                              : `${agendaTotal} of ${agendaTotal} discussed`,
                        ],
                        ["Decisions", String(onlyDept || !isState ? mine.length : 12)],
                        ["Action points", onlyDept ? String(points.length) : String(meeting.actionPoints)],
                        ["Departments", String(meeting.departments)],
                        [
                          "Attendance",
                          isState ? "26 of 28 (93%)" : `${departments.length} of ${departments.length}`,
                        ],
                      ]
                      : [
                        ["Agenda items", onlyDept || created ? String(agendaRows.length) : String(agendaTotal)],
                        ["Departments", String(meeting.departments)],
                        [
                          "Planned time",
                          created ? `${created.agenda.reduce((n, a) => n + a.minutes, 0)} minutes` : "2 hours",
                        ],
                        ["Mode", meeting.vc ? `In person + ${meeting.vc}` : "In person"],
                      ]
                    ).map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                        <dt className="text-xs font-medium text-t2">{k}</dt>
                        <dd className="font-semibold text-t1 text-right">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </Card>
              </div>
            </div>
          )}

          {tab === "agenda" && (
            <Card pad={false} title={onlyDept ? "Your department's items" : "Agenda"}>
              {agendaRows.length === 0 ? (
                <div className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-t2">No agenda items added to this meeting yet.</p>
                  {role === "section" && meeting.id === next.id && !held && (
                    <Button size="s" icon={ClipboardEdit} href="/meetings/new?step=3">
                      Add agenda items
                    </Button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-t2">
                      <tr>
                        <th className="px-4 py-3">No.</th>
                        <th className="px-4 py-3">Item</th>
                        <th className="px-4 py-3">Department</th>
                        <th className="px-4 py-3">File no.</th>
                        <th className="px-4 py-3 text-right">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-bd">
                      {agendaRows.map((a) => (
                        <tr key={a.no} className="hover:bg-subtle/60">
                          <td className="px-4 py-3 font-mono font-bold text-t1">{a.no}</td>
                          <td className="px-4 py-3 font-medium text-t1">{a.title}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <DeptTag name={deptById(a.dept).short} color={deptById(a.dept).color} />
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-t2">{a.fileNo ?? "—"}</td>
                          <td className="px-4 py-3 text-right tabular-nums text-t2">
                            {held && a.used ? `${Math.round(a.used)} of ${a.minutes} min` : `${a.minutes} min`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {tab === "participants" && (
            <Card
              pad={false}
              title={held ? "Participants and attendance" : "Participants"}
              subtitle={held && !onlyDept && isState ? "26 present · 2 absent · 1 represented" : undefined}
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-t2">
                    <tr>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Officer</th>
                      <th className="px-4 py-3">Required</th>
                      <th className="px-4 py-3">{held ? "Attendance" : "Update"}</th>
                      <th className="px-4 py-3">Mode</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-bd">
                    {people.map((d, i) => {
                      const u = created ? undefined : deptUpdates.find((x) => x.dept === d.id);
                      return (
                        <tr key={d.id} className="hover:bg-subtle/60">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <DeptTag name={d.short} color={d.color} />
                          </td>
                          <td className="px-4 py-3 font-medium text-t1">{d.hod}</td>
                          <td className="px-4 py-3 text-t2">Mandatory</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {!held ? (
                              <span
                                className={`font-semibold ${u?.state === "Submitted"
                                    ? "text-st-completed"
                                    : u?.state === "Partial"
                                      ? "text-st-due"
                                      : "text-st-overdue"
                                  }`}
                              >
                                {u?.state ?? "Not submitted"}
                              </span>
                            ) : !onlyDept && (d.id === "fisheries" || d.id === "tourism") ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-st-overdue">
                                <UserX size={14} aria-hidden /> Absent
                              </span>
                            ) : d.id === "pwd" ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-st-due">
                                <UserCheck size={14} aria-hidden /> Represented by Joint Secretary
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-st-completed">
                                <UserCheck size={14} aria-hidden /> Present
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-t2">
                            {meeting.vc && i % 3 === 1 ? meeting.vc : "In person"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {tab === "live" && (
            <Card title="Live console">
              <p className="mb-4 text-sm text-t1">
                Recording, bilingual transcript and AI detection run in a full-screen console. The hall and lounge
                displays follow the current agenda item.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <StartMeeting meeting={meeting} />
                <Button variant="secondary" icon={MonitorUp} href="/display/hall">
                  Hall LED display
                </Button>
                <Button variant="secondary" icon={MonitorUp} href="/display/lounge">
                  Lounge display
                </Button>
              </div>
            </Card>
          )}

          {tab === "transcript" && (
            <Card
              title="Recording and transcript"
              subtitle={
                onlyDept
                  ? `Transcript lines associated with ${deptById(onlyDept).short}'s agenda items.`
                  : "Original transcript, kept separately from AI-drafted text."
              }
            >
              <div className="flex flex-col gap-4">
                {demo && (
                  <AudioPlayer
                    duration="02:14:08"
                    position={pos}
                    onSeek={seek}
                    chapters={["00:02:10", "00:14:30", "00:34:12"].map((at, i) => ({
                      at,
                      label: `Item ${isState ? i * 2 + 1 : i + 1}`,
                    }))}
                  />
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="relative flex flex-1 min-w-52 items-center">
                    <Search size={14} className="pointer-events-none absolute left-3 text-t3" aria-hidden />
                    <input
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      placeholder="Search this transcript"
                      aria-label="Search this transcript"
                      className="h-9 w-full rounded-lg border border-bd-strong bg-surface pl-8 pr-3 text-xs text-t1 placeholder:text-t3 focus:border-primary-600 focus:outline-none"
                    />
                  </label>
                  <select
                    aria-label="Speaker"
                    value={speaker}
                    onChange={(e) => setSpeaker(e.target.value)}
                    className="h-9 rounded-lg border border-bd-strong bg-surface px-3 text-xs font-medium text-t1 cursor-pointer"
                  >
                    {["All speakers", ...Array.from(new Set(taggedLines.map((l) => l.who)))].map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                  {agendaRows.length > 0 && (
                    <select
                      aria-label="Agenda item"
                      value={agendaFilter}
                      onChange={(e) => setAgendaFilter(e.target.value)}
                      className="h-9 max-w-56 rounded-lg border border-bd-strong bg-surface px-3 text-xs font-medium text-t1 cursor-pointer"
                    >
                      <option value="All agendas">All agendas</option>
                      {agendaRows.map((a) => (
                        <option key={a.no} value={`Agenda #${a.no}`}>
                          {`Agenda #${a.no} · ${a.title}`}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
                  {shown.length === 0 && <p className="text-sm text-t2">No lines match this search.</p>}
                  {shown.map((l) => (
                    <article
                      key={l.t}
                      id={active === l.t ? "active-line" : undefined}
                      className={`flex items-start gap-3 rounded-lg border p-3 ${active === l.t ? "border-primary-500/60 bg-primary-50/40" : "border-bd bg-subtle/40"
                        }`}
                    >
                      <button
                        type="button"
                        onClick={() => setPos(toSec(l.t))}
                        className="shrink-0 rounded bg-sunken px-2 py-0.5 font-mono text-xs font-semibold text-primary-700 hover:bg-primary-100 cursor-pointer"
                      >
                        {l.t}
                      </button>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {l.who && (
                            <span className="text-xs font-semibold text-t1">
                              {l.who} <span className="font-normal text-t3">{l.des}</span>
                            </span>
                          )}
                          {l.matchedAgenda && (
                            <span className="inline-flex items-center rounded bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700 border border-primary-200 max-w-full truncate">
                              Agenda #{l.matchedAgenda.no}
                              {l.matchedAgenda.title ? ` · ${l.matchedAgenda.title}` : ""}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-t1">{l.text}</p>
                      </div>
                    </article>
                  ))}
                  {demo && (
                    <p className="flex items-center gap-2 rounded-lg border border-st-due/30 bg-st-due-bg/40 px-3 py-2 text-xs text-st-due">
                      <Lock size={13} aria-hidden /> 00:46:20–00:50:32 · Transcript capture was paused for confidential
                      discussion
                    </p>
                  )}
                </div>
                <p className="text-xs text-t3">Raw audio is kept for 90 days after proceedings are issued.</p>
              </div>
            </Card>
          )}

          {tab === "review" && (
            <Card title="AI review" ai>
              <p className="mb-4 text-sm text-t1">
                {status === "Ready for Review"
                  ? "The AI draft is waiting for verification. Nothing in it is official until the Chair approves it."
                  : "Verification is complete. Changes made by the reviewer are kept alongside the AI draft."}
              </p>
              <Button icon={Sparkles} href="/review">
                Open AI minutes review
              </Button>
            </Card>
          )}

          {tab === "proceedings" && (
            <Card title="Proceedings & Meeting Summary">
              {status === "Proceedings Issued" ? (
                <div className="flex flex-col gap-5">
                  <div className="flex flex-wrap items-center gap-4 rounded-xl border border-bd bg-subtle p-4 print:hidden">
                    <FileText size={30} className="shrink-0 text-primary-600" aria-hidden />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-sm font-bold text-t1">
                        {`${office.code}-MEET-${meeting.no}-summary.pdf`}
                      </span>
                      <span className="text-xs text-t2">{`Approved by ${office.officer}, ${office.designation}`}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-st-completed">
                        <ShieldCheck size={13} aria-hidden /> Entire meeting summary available to all participants
                      </span>
                    </div>
                    <Button variant="secondary" icon={Download} onClick={() => window.print()}>
                      Print / save PDF
                    </Button>
                  </div>

                  {/* Entire Meeting Summary (included in Print / Save PDF for all participants) */}
                  <div className="flex flex-col gap-5 rounded-xl border border-bd bg-surface p-5">
                    <div className="border-b border-bd pb-3">
                      <h3 className="text-base font-bold text-t1">{`TL Meeting #${meeting.no} · ${meeting.title}`}</h3>
                      <p className="text-xs text-t2">
                        {`${meeting.date} · ${meeting.time} · ${meeting.venue} · Chair: ${meeting.chair}`}
                      </p>
                    </div>

                    {(created?.agenda ?? agenda).length > 0 && (
                      <div className="flex flex-col gap-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-t2">Agenda Items</h4>
                        <ol className="divide-y divide-bd rounded-lg border border-bd">
                          {(created?.agenda ?? agenda).map((a) => (
                            <li key={a.no} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                              <span className="text-t1">
                                <strong className="font-mono text-xs text-primary-700">#{a.no}</strong> {a.title}
                              </span>
                              <DeptTag name={deptById(a.dept).short} color={deptById(a.dept).color} />
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {(paras.filter((p) => p.state !== "rejected").length > 0 || (content.summary?.length ?? 0) > 0) && (
                      <div className="flex flex-col gap-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-t2">Key Points of Discussion</h4>
                        <div className="space-y-2.5">
                          {paras
                            .filter((p) => p.state !== "rejected")
                            .map((p) => (
                              <div key={p.id} className="rounded-lg border border-bd bg-subtle/60 p-3">
                                <p className="text-xs font-semibold text-primary-700">{p.section}</p>
                                <p className="mt-1 text-sm text-t1 whitespace-pre-line">{p.text}</p>
                              </div>
                            ))}
                          {paras.filter((p) => p.state !== "rejected").length === 0 &&
                            content.summary?.map((s, idx) => (
                              <div key={idx} className="rounded-lg border border-bd bg-subtle/60 p-3">
                                <p className="text-sm text-t1">{s}</p>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    {decisions.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-t2">Decisions & Action Points</h4>
                        <ul className="divide-y divide-bd rounded-lg border border-bd">
                          {decisions.map((d, idx) => (
                            <li key={`${d.ts}-${idx}`} className="flex flex-col gap-1 px-3 py-2.5 text-sm">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-medium text-t1">{d.text}</span>
                                <DeptTag name={deptById(d.dept).short} color={deptById(d.dept).color} />
                              </div>
                              {d.ts && <span className="text-xs text-t2 font-mono">{d.ts}</span>}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-2 text-xs text-t2 print:hidden">
                    <AiBadge compact /> Verified by the TL Section and approved by the Chair.
                  </span>
                </div>
              ) : (
                <Alert
                  tone="warning"
                  title={
                    status === "Awaiting Chair Approval"
                      ? "Waiting for the Chair to approve and sign"
                      : "Draft is being verified by the Meeting Section"
                  }
                >
                  Draft text is not official and is not shown here.
                </Alert>
              )}
            </Card>
          )}

          {tab === "actions" && (
            <Card pad={false} title="Action points" subtitle="Select a row for details.">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-t2">
                    <tr>
                      <th className="px-4 py-3">ID</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Deadline</th>
                      <th className="px-4 py-3">Ageing</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-bd">
                    {points.slice(0, 12).map((a) => (
                      <tr
                        key={a.id}
                        tabIndex={0}
                        onClick={() => setOpen(a.id)}
                        onKeyDown={(e) => e.key === "Enter" && setOpen(a.id)}
                        className="cursor-pointer hover:bg-subtle/60 transition-colors"
                      >
                        <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-primary-600">{a.id}</td>
                        <td className="px-4 py-3 font-medium text-t1">{a.title}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <DeptTag name={deptById(a.dept).short} color={deptById(a.dept).color} />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap tabular-nums text-t1">{a.deadline}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {a.stage === "Closed" ? "—" : <DaysBadge days={a.daysLeft} />}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusChip status={a.status} size="s" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {tab === "audit" && (
            <Card pad={false} title="Audit" subtitle="Who did what, and what changed.">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-t2">
                    <tr>
                      <th className="px-4 py-3">When</th>
                      <th className="px-4 py-3">Who</th>
                      <th className="px-4 py-3">Event</th>
                      <th className="px-4 py-3">Before</th>
                      <th className="px-4 py-3">After</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-bd">
                    {audit.map((a, i) => (
                      <tr key={i} className="hover:bg-subtle/60">
                        <td className="px-4 py-3 whitespace-nowrap tabular-nums text-t2">{a.at}</td>
                        <td className="px-4 py-3 text-t1">{a.who}</td>
                        <td className="px-4 py-3 font-medium text-t1">{a.what}</td>
                        <td className="px-4 py-3 text-t2">{a.before ?? "—"}</td>
                        <td className="px-4 py-3 text-t1">{a.after ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}

      <ActionPointDrawer id={open} onClose={() => setOpen(null)} onlyDept={onlyDept} />
      {onlyDept && (
        <p className="inline-flex items-center gap-1.5 text-xs text-t2">
          <Lock size={12} aria-hidden /> Only {deptById(onlyDept).name} information is shown.{" "}
          <Link href="/actions" className="font-semibold text-primary-600 hover:underline">
            My action points
          </Link>
        </p>
      )}
    </div>
  );
}
