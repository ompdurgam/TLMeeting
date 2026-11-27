"use client";

import { usePortal } from "@/providers/PortalProvider";
import { downloadCsv } from "@/lib/csv";
import { toDmy } from "@/lib/dates";
import Link from "@/components/ui/AppLink";
import Button from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AiBadge, DaysBadge, DeptTag, PriorityChip, StatusChip } from "@/components/ui/Chips";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Download,
  FileSpreadsheet,
  FileText,
  Gavel,
} from "@/components/icons";
import { useToast } from "@/providers/ToastProvider";

/** Post-meeting TL Completion Report: Resolved, Carried Forward to Next Meeting, Important Minutes, and Orders/Instructions. */
export default function MeetingCompletionReport() {
  const { last, next, office, paras, rows, decisions, actionPoints, content, deptById, today } = usePortal();
  const toast = useToast();

  const resolved = actionPoints.filter(
    (a) => a.status === "Completed" || a.status === "No Further Action Required" || a.stage === "Closed",
  );
  const carryForward = actionPoints
    .filter((a) => a.status !== "Completed" && a.status !== "No Further Action Required" && a.stage !== "Closed")
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const exportReport = () => {
    downloadCsv(`tl-meeting-${last.no}-completion-report.csv`, [
      ["Section", "ID / Ref", "Title / Instruction", "Department", "Officer", "Deadline", "Status / Priority"],
      ...paras.map((p) => ["Important Minute", p.id, `${p.section}: ${p.text}`, "", "", "", p.state]),
      ...rows.map((r) => [
        "Order / Instruction",
        r.id,
        r.action,
        r.dept ? deptById(r.dept).short : "",
        r.officer,
        r.deadline ? toDmy(r.deadline) : "",
        r.priority,
      ]),
      ...resolved.map((a) => [
        "Resolved",
        a.id,
        a.title,
        deptById(a.dept).short,
        a.officer.name,
        a.deadline,
        a.status,
      ]),
      ...carryForward.map((a) => [
        `Carry Forward (#${next.no})`,
        a.id,
        a.title,
        deptById(a.dept).short,
        a.officer.name,
        a.deadline,
        `${a.status} (${a.daysLeft < 0 ? `${-a.daysLeft}d overdue` : `${a.daysLeft}d left`})`,
      ]),
    ]);
    toast(`Completion report for Meeting #${last.no} exported`);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Report Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-bd border-t-4 border-t-primary-600 bg-surface p-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-primary-700">
            {office.org} · Post-Meeting TL Report
          </span>
          <h2 className="mt-1 text-xl font-bold text-t1">
            {`${office.meetingName} #${last.no} — Completion & Carry-Forward Report`}
          </h2>
          <p className="mt-0.5 text-xs text-t2">
            {`Held on ${last.date} · Chaired by ${office.designation} · Generated ${today.date}`}
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="s" icon={FileSpreadsheet} onClick={exportReport}>
            Export CSV
          </Button>
          <Button variant="secondary" size="s" icon={Download} onClick={() => window.print()}>
            Print / PDF
          </Button>
        </div>
      </div>

      {/* 4 Summary Tiles */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-bd border-t-3 border-t-st-completed bg-surface p-4">
          <span className="text-xs font-medium uppercase tracking-wider text-t2">Resolved / Closed</span>
          <p className="mt-1 text-2xl font-bold text-st-completed tabular-nums">{resolved.length}</p>
          <span className="text-xs text-t3">Completed or NFA</span>
        </div>
        <div className="rounded-lg border border-bd border-t-3 border-t-st-due bg-surface p-4">
          <span className="text-xs font-medium uppercase tracking-wider text-t2">Going to Next (#{next.no})</span>
          <p className="mt-1 text-2xl font-bold text-st-due tabular-nums">{carryForward.length}</p>
          <span className="text-xs text-t3">Carried forward on {next.date}</span>
        </div>
        <div className="rounded-lg border border-bd border-t-3 border-t-primary-600 bg-surface p-4">
          <span className="text-xs font-medium uppercase tracking-wider text-t2">Important Minutes</span>
          <p className="mt-1 text-2xl font-bold text-t1 tabular-nums">{paras.length + decisions.length}</p>
          <span className="text-xs text-t3">Discussion &amp; decisions</span>
        </div>
        <div className="rounded-lg border border-bd border-t-3 border-t-accent-fill bg-surface p-4">
          <span className="text-xs font-medium uppercase tracking-wider text-t2">Orders &amp; Instructions</span>
          <p className="mt-1 text-2xl font-bold text-primary-700 tabular-nums">{rows.length}</p>
          <span className="text-xs text-t3">Actionable directives</span>
        </div>
      </div>

      {/* 1. Important Minutes of Discussion */}
      <Card
        title="1. Important Minutes & Key Decisions"
        subtitle="Discussion highlights and chair rulings extracted from the meeting"
        actions={<FileText size={17} className="text-primary-600" aria-hidden />}
      >
        <div className="space-y-3">
          {paras.map((p, i) => (
            <div key={p.id} className="rounded-lg border border-bd bg-subtle/40 p-3.5">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-primary-700">
                  {i + 1}. {p.section}
                </span>
                {p.state === "accepted" ? <AiBadge verifiedBy={office.section.officer} /> : <AiBadge compact />}
              </div>
              <p className="text-sm leading-relaxed text-t1">{p.text}</p>
            </div>
          ))}
          {decisions.length > 0 && (
            <div className="pt-2">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-t2">Recorded Decisions</h3>
              <ul className="divide-y divide-bd rounded-lg border border-bd">
                {decisions.map((d, idx) => (
                  <li key={idx} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm">
                    <span className="text-t1">{d.text}</span>
                    <div className="flex items-center gap-2">
                      {d.dept && <DeptTag name={deptById(d.dept).short} color={deptById(d.dept).color} />}
                      <span className="font-mono text-xs text-t3">{d.ts}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Card>

      {/* 2. Orders & Instructions */}
      <Card
        title="2. Orders & Instructions Issued"
        subtitle="New directives assigned to departments with deadlines"
        pad={false}
        actions={<Gavel size={17} className="text-primary-600" aria-hidden />}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-t2">
              <tr>
                <th className="px-4 py-3">No.</th>
                <th className="px-4 py-3">Order / Instruction</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Officer</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Priority</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bd">
              {rows.map((r, idx) => {
                const d = r.dept ? deptById(r.dept) : null;
                return (
                  <tr key={r.id} className="hover:bg-subtle/50">
                    <td className="px-4 py-3 font-mono text-xs text-t2">{idx + 1}</td>
                    <td className="px-4 py-3 font-medium text-t1 min-w-56">{r.action}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {d ? <DeptTag name={d.short} color={d.color} /> : <span className="text-xs text-t3">Unassigned</span>}
                    </td>
                    <td className="px-4 py-3 text-t2 whitespace-nowrap">{r.officer || "—"}</td>
                    <td className="px-4 py-3 tabular-nums whitespace-nowrap text-t1">
                      {r.deadline ? toDmy(r.deadline) : "—"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <PriorityChip priority={r.priority} />
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-sm text-t2">
                    No new orders recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* 3 & 4. Resolved vs Going to Next Meeting */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card
          title={`3. Resolved Issues (${resolved.length})`}
          subtitle="Completed or closed during this TL review"
          actions={<CheckCircle2 size={17} className="text-st-completed" aria-hidden />}
          pad={false}
        >
          <ul className="divide-y divide-bd">
            {resolved.slice(0, 8).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <Link href={`/actions/${a.id}`} className="flex min-w-0 flex-1 flex-col hover:text-primary-600">
                  <span className="font-mono text-[11px] text-t3">{a.id}</span>
                  <span className="text-sm font-medium text-t1 truncate">{a.title}</span>
                </Link>
                <DeptTag name={deptById(a.dept).short} color={deptById(a.dept).color} />
                <StatusChip status={a.status} size="s" />
              </li>
            ))}
            {resolved.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-t2">No resolved items in this cycle.</li>
            )}
          </ul>
        </Card>

        <Card
          title={`4. Going to Next TL Meeting #${next.no} (${carryForward.length})`}
          subtitle={`Unresolved, overdue, or carried forward to ${next.date}`}
          actions={<ClipboardList size={17} className="text-st-due" aria-hidden />}
          pad={false}
          footer={{ label: "Open all in TL Register", href: "/actions?view=overdue" }}
        >
          {content.carriedForward && content.carriedForward.length > 0 && (
            <div className="border-b border-bd bg-st-due-bg/30 px-4 py-2.5 text-xs text-t1">
              <strong className="text-st-due">Agenda items carried forward:</strong>{" "}
              {content.carriedForward.join(" · ")}
            </div>
          )}
          <ul className="divide-y divide-bd">
            {carryForward.slice(0, 8).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <Link href={`/actions/${a.id}`} className="flex min-w-0 flex-1 flex-col hover:text-primary-600">
                  <span className="font-mono text-[11px] text-t3">{a.id}</span>
                  <span className="text-sm font-medium text-t1 truncate">{a.title}</span>
                </Link>
                <DeptTag name={deptById(a.dept).short} color={deptById(a.dept).color} />
                <DaysBadge days={a.daysLeft} />
                <ArrowRight size={14} className="shrink-0 text-t3" aria-hidden />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
