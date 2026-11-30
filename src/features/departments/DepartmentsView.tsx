"use client";

import { useState } from "react";
import { usePortal } from "@/providers/PortalProvider";
import Link from "@/components/ui/AppLink";
import {
  LayoutDashboard,
  List,
  Pencil,
  Plus,
  TrendingDown,
  TrendingUp,
} from "@/components/icons";
import Button from "@/components/ui/Button";
import { SearchInput } from "@/components/ui/Form";
import { Tabs } from "@/components/ui/Overlay";
import {
  Card,
  KpiCard,
  KpiRow,
  PageHeader,
  Progress,
} from "@/components/ui/Card";
import { Gauge } from "@/components/charts/Charts";
import ParticipantModal, {
  EMPTY_PARTICIPANT,
  type ParticipantForm,
} from "./ParticipantModal";

export default function DepartmentsView() {
  const { departments, office, role } = usePortal();
  const canMap = role === "section" || role === "admin";
  const ranked = [...departments].sort((a, b) => a.rank - b.rank);
  const total = departments.reduce((n, d) => n + d.total, 0);
  const done = departments.reduce((n, d) => n + d.completed, 0);
  const overdue = departments.reduce((n, d) => n + d.overdue, 0);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<ParticipantForm>(EMPTY_PARTICIPANT);
  const [view, setView] = useState<"cards" | "list">("cards");
  const [q, setQ] = useState("");
  const shown = ranked.filter((d) =>
    `${d.name} ${d.short} ${d.hod} ${d.nodal ?? ""} ${d.mobile ?? ""} ${d.email ?? ""}`
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  const edit = (d: (typeof departments)[number]) => {
    setForm({
      ...EMPTY_PARTICIPANT,
      id: d.id,
      name: d.name,
      short: d.short,
      hod: d.hod,
      nodal: d.nodal ?? "",
      mobile: d.mobile ?? "",
      email: d.email ?? "",
    });
    setOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Departments & Participants"
        description={`Departments, directorates, and officer representatives reviewed by ${office.designation}.`}
        actions={
          canMap ? (
            <Button
              icon={Plus}
              onClick={() => {
                setForm(EMPTY_PARTICIPANT);
                setOpen(true);
              }}
            >
              Add participant
            </Button>
          ) : undefined
        }
      />

      <KpiRow>
        <KpiCard label="Participants" value={String(departments.length)} />
        <KpiCard label="Action points" value={String(total)} />
        <KpiCard
          label="Completed"
          value={`${total ? Math.round((done / total) * 100) : 0}%`}
          tone="completed"
        />
        <KpiCard
          label="Overdue"
          value={String(overdue)}
          tone="overdue"
          href="/actions?view=overdue"
        />
      </KpiRow>

      {ranked.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            variant="segmented"
            tabs={[
              {
                id: "cards",
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    <LayoutDashboard size={15} aria-hidden /> Cards
                  </span>
                ),
              },
              {
                id: "list",
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    <List size={15} aria-hidden /> List
                  </span>
                ),
              },
            ]}
            value={view}
            onChange={setView}
          />
          <div className="w-full sm:w-72">
            <SearchInput
              placeholder="Search participant, designation, contact"
              value={q}
              onChange={setQ}
            />
          </div>
        </div>
      )}

      {view === "list" && ranked.length > 0 ? (
        <Card pad={false}>
          {shown.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-t2">
              No participant matches “{q}”.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-t2">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Participant</th>
                    <th className="px-4 py-3">Designation / HoD</th>
                    <th className="px-4 py-3">Representative</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3 text-right">Index</th>
                    <th className="px-4 py-3 text-right">Action points</th>
                    <th className="px-4 py-3 text-right">Pending</th>
                    <th className="px-4 py-3 text-right">Overdue</th>
                    <th className="px-4 py-3 text-right">Done</th>
                    {canMap && (
                      <th className="px-4 py-3">
                        <span className="sr-only">Edit</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-bd">
                  {shown.map((d) => (
                    <tr
                      key={d.id}
                      className="hover:bg-subtle/60 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-bold text-t1">
                        #{d.rank}
                      </td>
                      <td className="px-4 py-3 min-w-56">
                        <Link
                          href={`/actions?dept=${d.id}`}
                          className="flex items-start gap-2"
                        >
                          <span
                            className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ background: d.color }}
                            aria-hidden
                          />
                          <span className="flex flex-col">
                            <span className="font-semibold text-t1 hover:text-primary-600 transition-colors">
                              {d.name}
                            </span>
                            <span className="text-xs text-t3">{d.short}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-t1">{d.hod}</td>
                      <td className="px-4 py-3 text-t1">
                        {d.nodal || <span className="text-t3">—</span>}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {d.mobile || d.email ? (
                          <span className="flex flex-col text-t2">
                            {d.mobile && (
                              <span className="tabular-nums">{d.mobile}</span>
                            )}
                            {d.email && (
                              <span className="truncate">{d.email}</span>
                            )}
                          </span>
                        ) : (
                          <span className="text-t3">Not added</span>
                        )}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold tabular-nums ${d.index >= 70 ? "text-st-completed" : d.index >= 50 ? "text-st-due" : "text-st-overdue"}`}
                      >
                        {d.total ? d.index : "—"}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-t1">
                        {d.total}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-t1">
                        {d.pending}
                      </td>
                      <td
                        className={`px-4 py-3 text-right tabular-nums ${d.overdue ? "font-semibold text-st-overdue" : "text-t1"}`}
                      >
                        {d.overdue}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-t1">
                        {d.total
                          ? `${Math.round((d.completed / d.total) * 100)}%`
                          : "—"}
                      </td>
                      {canMap && (
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="s"
                            variant="ghost"
                            icon={Pencil}
                            aria-label={`Edit ${d.name}`}
                            onClick={() => edit(d)}
                          >
                            Edit
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ranked.length === 0 && (
            <Card className="col-span-full">
              <div className="flex flex-col items-start gap-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-t1">
                    No participants mapped yet
                  </p>
                  <p className="text-xs text-t2">
                    Add the departments, directorates, or officer
                    representatives that participate in {office.designation} TL
                    meetings.
                  </p>
                </div>
                {canMap && (
                  <Button
                    icon={Plus}
                    onClick={() => {
                      setForm(EMPTY_PARTICIPANT);
                      setOpen(true);
                    }}
                  >
                    Add participant
                  </Button>
                )}
              </div>
            </Card>
          )}
          {ranked.length > 0 && shown.length === 0 && (
            <p className="col-span-full py-8 text-center text-sm text-t2">
              No participant matches “{q}”.
            </p>
          )}
          {shown.map((d) => (
            <Link
              key={d.id}
              href={`/actions?dept=${d.id}`}
              className="group flex flex-col gap-4 rounded-2xl border border-bd bg-surface p-5 shadow-xs transition-all hover:border-primary-500/50 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-t2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ background: d.color }}
                    />
                    Rank #{d.rank}
                    {canMap && (
                      <button
                        type="button"
                        aria-label={`Edit ${d.name}`}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          edit(d);
                        }}
                        className="ml-auto inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-t3 hover:bg-sunken hover:text-t1 cursor-pointer"
                      >
                        <Pencil size={11} aria-hidden /> Edit
                      </button>
                    )}
                  </span>
                  <span className="text-base font-bold text-t1 group-hover:text-primary-600 transition-colors">
                    {d.name}
                  </span>
                  <span className="text-xs text-t2 truncate">
                    {d.hod}
                    {d.nodal ? ` · Rep: ${d.nodal}` : ""}
                  </span>
                </div>
                <Gauge value={d.index} size={84} label="Index" />
              </div>

              <Progress
                value={d.completed}
                max={d.total}
                tone={
                  d.index >= 70
                    ? "completed"
                    : d.index >= 50
                      ? "due"
                      : "overdue"
                }
                label={`${d.name} completion`}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-bd/80 pt-3 text-xs text-t2 tabular-nums">
                <span>
                  <strong className="text-t1">{d.pending}</strong> pending
                </span>
                <span
                  className={
                    d.overdue >= 10 ? "text-st-overdue font-semibold" : ""
                  }
                >
                  <strong>{d.overdue}</strong> overdue
                </span>
                <span>
                  <strong className="text-t1">{d.avgDays}</strong> avg days
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${d.trend >= 0 ? "text-st-completed" : "text-st-overdue"}`}
                >
                  {d.trend >= 0 ? (
                    <TrendingUp size={13} aria-hidden />
                  ) : (
                    <TrendingDown size={13} aria-hidden />
                  )}
                  {Math.abs(d.trend)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Card title="How the index is calculated">
        <p className="text-sm text-t2">
          Closure rate (40%) · Updates submitted before the cut-off (25%) ·
          Ageing of open items (20%) · Extensions requested (15%). Recalculated
          after every meeting.
        </p>
      </Card>

      <ParticipantModal
        open={open}
        initial={form}
        showHindi
        onClose={() => setOpen(false)}
      />
    </div>
  );
}
