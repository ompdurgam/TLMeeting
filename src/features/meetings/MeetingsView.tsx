"use client";

import { usePortal } from "@/providers/PortalProvider";
import { addDays, dayNumber, toDmy } from "@/lib/dates";
import Link from "@/components/ui/AppLink";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, List, Plus, RotateCcw, Video } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, EmptyState, PageHeader } from "@/components/ui/Card";
import { MeetingStatusChip } from "@/components/ui/Chips";
import { SearchInput } from "@/components/ui/Form";
import { Alert, Tabs } from "@/components/ui/Overlay";
import { searchable } from "@/i18n/translate";
import type { Meeting, MeetingStatus, Role } from "@/types/domain";

const hrefFor = (m: Meeting) => `/meetings/${m.id}`;

const statusColor: Partial<Record<MeetingStatus, string>> = {
  Scheduled: "var(--st-notstarted)",
  "Agenda Published": "var(--st-progress)",
  Live: "var(--recording)",
  "Ready for Review": "var(--ai-icon)",
  "Awaiting Chair Approval": "var(--st-due)",
  "Proceedings Issued": "var(--st-completed)",
};

function FilterPill({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  const active = value !== options[0];
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`h-9 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer focus:outline-none ${
        active
          ? "border-primary-600 bg-primary-50 text-primary-700"
          : "border-bd-strong bg-surface text-t1 hover:bg-subtle"
      }`}
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

export default function MeetingsView({ role }: { role: Role }) {
  const { meetings: base, published: added, office, today } = usePortal();
  const [view, setView] = useState<"list" | "calendar">("list");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [chair, setChair] = useState("All chairs");
  const [range, setRange] = useState("All dates");
  const [kind, setKind] = useState("All types");
  const [justPublished, setJustPublished] = useState<number | null>(null);

  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get("published"));
    if (n > 1) setJustPublished(n);
  }, []);

  const all = useMemo(() => [...base, ...added].sort((a, b) => dayNumber(b.date) - dayNumber(a.date)), [base, added]);
  const rows = all.filter(
    (m) =>
      (status === "All statuses" || m.status === status) &&
      (chair === "All chairs" || m.chair === chair) &&
      (kind === "All types" || (kind === "TL review") === m.title.startsWith(office.meetingName)) &&
      (range === "All dates" ||
        (range === "This month" ? m.date.endsWith(today.date.slice(2)) : dayNumber(m.date) >= dayNumber(today.date))) &&
      `${m.no} ${searchable(m.title)} ${searchable(m.venue)}`.toLowerCase().includes(q.toLowerCase()),
  );
  const filtered =
    status !== "All statuses" || chair !== "All chairs" || range !== "All dates" || kind !== "All types" || q;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Meetings"
        description={office.scope}
        actions={
          role === "section" ? (
            <Button icon={Plus} href="/meetings/new">
              Create TL Meeting
            </Button>
          ) : undefined
        }
      />

      {justPublished && (
        <Alert tone="success" title={`Meeting #${justPublished} published · Agenda Published`}>
          Departments were notified in the portal.
        </Alert>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          variant="segmented"
          tabs={[
            {
              id: "list",
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <List size={15} aria-hidden /> List
                </span>
              ),
            },
            {
              id: "calendar",
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays size={15} aria-hidden /> Calendar
                </span>
              ),
            },
          ]}
          value={view}
          onChange={setView}
        />

        <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
          <div className="min-w-56 flex-1 max-w-xs">
            <SearchInput placeholder="Search meetings" value={q} onChange={setQ} />
          </div>
          <FilterPill
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              "All statuses",
              "Scheduled",
              "Agenda Published",
              "Ready for Review",
              "Awaiting Chair Approval",
              "Proceedings Issued",
            ]}
          />
          <FilterPill
            label="Chair"
            value={chair}
            onChange={setChair}
            options={["All chairs", ...Array.from(new Set(base.map((m) => m.chair)))]}
          />
          <FilterPill
            label="Date"
            value={range}
            onChange={setRange}
            options={["All dates", "This month", "Upcoming"]}
          />
          <FilterPill
            label="Meeting type"
            value={kind}
            onChange={setKind}
            options={["All types", "TL review", "Sector review"]}
          />
          {filtered && (
            <Button
              variant="ghost"
              size="s"
              icon={RotateCcw}
              onClick={() => {
                setQ("");
                setStatus("All statuses");
                setChair("All chairs");
                setRange("All dates");
                setKind("All types");
              }}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {view === "list" ? (
        <Card pad={false}>
          {rows.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No meetings match these filters"
              text="Try a different status or date range."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-t2">
                  <tr>
                    <th className="px-4 py-3">No.</th>
                    <th className="px-4 py-3">Meeting</th>
                    <th className="px-4 py-3">Date &amp; time</th>
                    <th className="px-4 py-3">Chair</th>
                    <th className="px-4 py-3">Venue / VC</th>
                    <th className="px-4 py-3 text-right">Depts</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action points</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bd">
                  {rows.map((m) => (
                    <tr key={m.id} className="hover:bg-subtle/60 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-t1">#{m.no}</td>
                      <td className="px-4 py-3 min-w-52">
                        <Link href={hrefFor(m)} className="font-semibold text-t1 hover:text-primary-600 transition-colors">
                          {m.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-t1 tabular-nums">{m.date}</div>
                        <div className="text-xs text-t2">{m.time}</div>
                      </td>
                      <td className="px-4 py-3 text-t1">{m.chair}</td>
                      <td className="px-4 py-3">
                        <div className="text-t1">{m.venue}</div>
                        {m.vc && (
                          <div className="inline-flex items-center gap-1 text-xs text-t2">
                            <Video size={12} aria-hidden /> {m.vc}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-t1">{m.departments}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <MeetingStatusChip status={m.status} />
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-t1">{m.actionPoints || "—"}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Button size="s" variant="ghost" href={hrefFor(m)}>
                          Open
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : (
        <CalendarView meetings={rows} />
      )}
    </div>
  );
}

function CalendarView({ meetings }: { meetings: Meeting[] }) {
  const [mode, setMode] = useState<"month" | "week">("month");
  const { today } = usePortal();
  const [offset, setOffset] = useState(0);
  const base = new Date(
    Date.UTC(Number(today.date.slice(6)), Number(today.date.slice(3, 5)) - 1 + (mode === "month" ? offset : 0), 1),
  );
  const monthName = base.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
  const first = toDmy(base.toISOString().slice(0, 10));
  const lead = (dayNumber(first) + 4) % 7;
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i - lead)).filter(
    (_, i, all) => i < 35 || all[35].slice(3) === first.slice(3),
  );
  const sunday = addDays(today.date, offset * 7 - ((dayNumber(today.date) + 4) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(sunday, i));
  const shown = mode === "month" ? cells : week;

  return (
    <Card
      title={mode === "month" ? monthName : `Week of ${week[0]}`}
      actions={
        <div className="flex items-center gap-2">
          <Tabs
            variant="segmented"
            tabs={[
              { id: "month", label: "Month" },
              { id: "week", label: "Week" },
            ]}
            value={mode}
            onChange={(m) => {
              setMode(m);
              setOffset(0);
            }}
          />
          <Button variant="ghost" size="s" icon={ChevronLeft} aria-label="Previous" onClick={() => setOffset(offset - 1)} />
          <Button variant="ghost" size="s" icon={ChevronRight} aria-label="Next" onClick={() => setOffset(offset + 1)} />
        </div>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-t2">
        {Object.entries(statusColor).map(([k, c]) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full" style={{ background: c }} /> {k}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-bd bg-bd" role="grid">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <span
            key={d}
            role="columnheader"
            className="bg-subtle py-2 text-center text-xs font-semibold uppercase text-t2"
          >
            {d}
          </span>
        ))}
        {shown.map((c) => {
          const ms = meetings.filter((x) => x.date === c);
          const outside = c.slice(3) !== first.slice(3);
          const isToday = c === today.date;
          return (
            <div
              key={c}
              role="gridcell"
              className={`flex flex-col gap-1 bg-surface p-2 ${mode === "week" ? "min-h-40" : "min-h-24"} ${
                outside ? "bg-subtle/60 text-t3" : ""
              }`}
            >
              <span
                className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                  isToday ? "bg-primary-600 text-on-primary" : "text-t2"
                }`}
              >
                {Number(c.slice(0, 2))}
              </span>
              {ms.map((m) => (
                <Link
                  key={m.id}
                  href={hrefFor(m)}
                  style={{ borderLeftColor: statusColor[m.status] ?? "var(--primary-600)" }}
                  title={`#${m.no} ${m.title} · ${m.status}`}
                  className="flex flex-col rounded-md border border-bd border-l-4 bg-subtle/70 px-2 py-1 text-[11px] hover:bg-primary-50/60 transition-colors"
                >
                  <strong className="text-t2">{m.time}</strong>
                  <span className="font-medium text-t1 truncate">
                    #{m.no} {m.title}
                  </span>
                </Link>
              ))}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
