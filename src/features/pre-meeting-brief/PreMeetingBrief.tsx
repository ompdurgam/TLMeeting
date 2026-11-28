"use client";

import { usePortal } from "@/providers/PortalProvider";
import Link from "@/components/ui/AppLink";
import { AlertTriangle, CalendarClock, MapPin, Repeat, UserX, Video } from "@/components/icons";
import { PageHeader } from "@/components/ui/Card";
import { AiBadge, DaysBadge, DeptTag, StatusChip } from "@/components/ui/Chips";
import BriefActions from "@/features/pre-meeting-brief/BriefActions";

export default function PreMeetingBrief() {
  const w = usePortal();
  const own = w.content.brief;
  const { actionPoints, office, next, deptById, agenda, departmentItems, decisions } = w;
  const open = actionPoints
    .filter((a) => a.status !== "Completed" && a.status !== "No Further Action Required" && a.stage !== "Closed")
    .sort((a, b) => a.daysLeft - b.daysLeft);
  const topIssues =
    own?.issues ??
    open.slice(0, 5).map((a) => ({
      title: a.title,
      dept: a.dept,
      why: a.lastInstruction || `${a.status} · Due ${a.deadline}`,
    }));
  const attention =
    own?.attention ??
    [...w.departments]
      .filter((d) => d.overdue > 0 || d.pending > 0)
      .sort((a, b) => b.overdue - a.overdue || b.pending - a.pending || a.index - b.index)
      .slice(0, 5)
      .map((d) => ({ dept: d.id, reason: `${d.overdue} overdue, ${d.pending} pending (index ${d.index}).` }));
  const notSubmitted =
    own?.missing ?? w.updates.filter((u) => u.state === "Not submitted").map((u) => deptById(u.dept).name);
  const previousFromAp = actionPoints
    .filter((a) => w.last.no > 0 && a.meeting.startsWith(`#${w.last.no} `))
    .slice(0, 5)
    .map((a) => ({ text: a.lastInstruction || a.title, status: a.status }));
  const previous =
    own?.previous ??
    (previousFromAp.length > 0
      ? previousFromAp
      : decisions.slice(0, 5).map((d) => ({ text: d.text, status: "In Progress" as const })));
  const recurring = own?.recurring ?? w.insights.filter((i) => i.kind !== "Delay risk").map((i) => i.text);
  const over60 = open.filter((a) => a.daysLeft <= (w.isState ? -40 : -30));
  const agendaCount = agenda.length || w.agendaTotal;
  const atrByTitle = new Map(departmentItems.map((i) => [`${i.agendaNo}:${i.title}`, i]));

  return (
    <div className="flex flex-col gap-6">
      <div className="no-print">
        <PageHeader
          crumbs={[{ label: "Command Center", href: "/chair" }, { label: "Pre-Meeting Brief" }]}
          title="Pre-Meeting Brief"
          status={<AiBadge />}
          description={
            next.no > 0
              ? `TL Meeting #${next.no} · ${next.date}. One-page executive brief before entering the hall.`
              : "Executive summary of open action points and department readiness."
          }
          actions={<BriefActions />}
        />
      </div>

      <article
        aria-label="Pre-meeting brief, printable"
        className="mx-auto w-full max-w-5xl rounded-2xl border border-bd bg-surface p-6 shadow-sm sm:p-10 print:border-0 print:shadow-none print:p-0"
      >
        {/* Letterhead */}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-primary-600 pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-primary-600">{office.org}</p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-t1 sm:text-2xl">
              {next.no > 0
                ? `Pre-Meeting Brief — ${office.meetingName} #${next.no}`
                : `Pre-Meeting Brief — ${office.meetingName}`}
            </h2>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-ai-border bg-ai-bg px-3 py-1 text-xs font-medium text-ai-text">
            <AiBadge compact /> AI-generated · verify before use
          </span>
        </header>

        {/* Meta strip */}
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl bg-subtle px-4 py-3 text-xs font-medium text-t2">
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock size={15} className="text-primary-600" aria-hidden /> {next.day}, {next.date}, {next.time}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={15} className="text-primary-600" aria-hidden /> {next.venue}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Video size={15} className="text-primary-600" aria-hidden /> {next.vc}
          </span>
          <span className="ml-auto font-semibold text-t1">
            {`${agendaCount} agenda items · ${w.departments.length} departments`}
          </span>
        </div>

        {/* Complete Agenda */}
        <section className="mt-7">
          <h3 className="text-sm font-bold uppercase tracking-wider text-t2">
            {`Agenda items (${agenda.length})`}
          </h3>
          {agenda.length === 0 ? (
            <p className="mt-2 text-xs text-t3">No agenda items scheduled for this meeting yet.</p>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-xl border border-bd">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase text-t2">
                  <tr>
                    <th className="px-4 py-2.5">#</th>
                    <th className="px-4 py-2.5">Agenda point</th>
                    <th className="px-4 py-2.5">Department</th>
                    <th className="px-4 py-2.5">ATR status</th>
                    <th className="px-4 py-2.5 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bd">
                  {agenda.map((a) => {
                    const d = deptById(a.dept);
                    const atr =
                      atrByTitle.get(`${a.no}:${a.title}`) ??
                      departmentItems.find((i) => i.title === a.title);
                    return (
                      <tr key={a.no} className="hover:bg-subtle/50">
                        <td className="px-4 py-2.5 font-mono text-xs font-semibold text-primary-700">{a.no}</td>
                        <td className="px-4 py-2.5 text-t1">
                          <div className="font-medium">{a.title}</div>
                          {atr?.remark && (
                            <p className="mt-0.5 text-xs text-t2">ATR: {atr.remark}</p>
                          )}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <DeptTag name={d.short} color={d.color} />
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          {atr ? <StatusChip status={atr.status} size="s" /> : <span className="text-xs text-t3">{a.status}</span>}
                        </td>
                        <td className="px-4 py-2.5 text-right text-xs text-t2 tabular-nums">{a.minutes} min</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Top issues */}
        <section className="mt-7">
          <h3 className="text-sm font-bold uppercase tracking-wider text-t2">
            {`Top ${topIssues.length} issues to raise`}
          </h3>
          {topIssues.length === 0 ? (
            <p className="mt-2 text-xs text-t3">No open action points flagged for escalation.</p>
          ) : (
            <ol className="mt-3 space-y-3">
              {topIssues.map((i, idx) => {
                const d = deptById(i.dept);
                return (
                  <li key={i.title} className="flex gap-3 rounded-xl border border-bd bg-subtle/40 p-3.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary-600 text-xs font-bold text-on-primary">
                      {idx + 1}
                    </span>
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm font-semibold text-t1">{i.title}</strong>
                        <DeptTag name={d.short} color={d.color} />
                      </div>
                      <p className="text-xs text-t2">{i.why}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* Two columns: Attention & Missing ATRs */}
        <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2">
          <section className="rounded-xl border border-bd p-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-t2">Departments needing attention</h3>
            {attention.length === 0 ? (
              <p className="mt-3 text-xs text-t3">No departments currently have overdue or pending items.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {attention.map((a) => {
                  const d = deptById(a.dept);
                  return (
                    <li key={a.dept} className="flex items-start gap-2.5 text-sm">
                      <DeptTag name={d.short} color={d.color} />
                      <span className="text-xs text-t1 leading-relaxed">{a.reason}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-bd p-4">
            <h3 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-t2">
              <UserX size={15} className="text-st-overdue" aria-hidden /> ATRs not submitted ({notSubmitted.length})
            </h3>
            {notSubmitted.length === 0 ? (
              <p className="mt-3 text-xs text-t3">All departments have submitted their ATR updates.</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {notSubmitted.map((n) => (
                  <span
                    key={n}
                    className="rounded-lg border border-st-overdue/25 bg-st-overdue-bg/60 px-2.5 py-1 text-xs font-medium text-st-overdue"
                  >
                    {n}
                  </span>
                ))}
              </div>
            )}
            {next.cutoff && <p className="mt-3 text-xs text-t3">Cut-off {next.cutoff}.</p>}
          </section>
        </div>

        {/* Long Overdue Table */}
        <section className="mt-7">
          <h3 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-t2">
            <AlertTriangle size={15} className="text-st-overdue" aria-hidden />
            {`Items overdue for more than ${w.isState ? 40 : 30} days`}
          </h3>
          <div className="mt-3 overflow-x-auto rounded-xl border border-bd">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase text-t2">
                <tr>
                  <th className="px-4 py-2.5">ID</th>
                  <th className="px-4 py-2.5">Action point</th>
                  <th className="px-4 py-2.5">Department</th>
                  <th className="px-4 py-2.5">Overdue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bd">
                {over60.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-3 text-xs text-t3">
                      {`No items overdue beyond ${w.isState ? 40 : 30} days.`}
                    </td>
                  </tr>
                )}
                {over60.map((a) => (
                  <tr key={a.id} className="hover:bg-subtle/50">
                    <td className="px-4 py-2.5 font-mono text-xs whitespace-nowrap">
                      <Link href={`/actions/${a.id}`} className="font-semibold text-primary-600 hover:underline">
                        {a.id}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-t1">{a.title}</td>
                    <td className="px-4 py-2.5 text-xs font-medium text-t2">{deptById(a.dept).short}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <DaysBadge days={a.daysLeft} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recurring + Previous Instructions */}
        <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2">
          <section className="rounded-xl border border-bd p-4">
            <h3 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-t2">
              <Repeat size={15} className="text-primary-600" aria-hidden /> Recurring issues
            </h3>
            {recurring.length === 0 ? (
              <p className="mt-3 text-xs text-t3">No recurring issues flagged.</p>
            ) : (
              <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs text-t1 leading-relaxed">
                {recurring.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-bd p-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-t2">
              Previous meeting’s key instructions
            </h3>
            {previous.length === 0 ? (
              <p className="mt-3 text-xs text-t3">No instructions recorded from the previous meeting.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {previous.map((p, idx) => (
                  <li key={`${p.text}-${idx}`} className="flex items-start gap-2.5">
                    <StatusChip status={p.status} size="s" />
                    <span className="text-xs text-t1 leading-relaxed">{p.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <footer className="mt-8 border-t border-bd pt-4 text-right text-xs font-medium text-t3">
          {`Prepared by TL Section · ${w.today.date}`}
        </footer>
      </article>
    </div>
  );
}
