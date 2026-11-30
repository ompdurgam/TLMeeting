"use client";

import { usePortal } from "@/providers/PortalProvider";
import { addDays, dayNumber, to24Hour, toDmy } from "@/lib/dates";
import Link from "@/components/ui/AppLink";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, List, Plus, RotateCcw, Star, Video } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, EmptyState, PageHeader } from "@/components/ui/Card";
import { MeetingStatusChip } from "@/components/ui/Chips";
import { SearchInput } from "@/components/ui/Form";
import { Alert, Tabs } from "@/components/ui/Overlay";
import { searchable } from "@/i18n/translate";
import type { Meeting, MeetingStatus, Role } from "@/types/domain";
import type { Holiday } from "@/types/portal";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { usePrefs } from "@/providers/PreferencesProvider";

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
  width,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  /** A select is as wide as its longest option; a fixed width keeps the filters on one line */
  width: string;
}) {
  const active = value !== options[0];
  return (
    <select
      aria-label={label}
      title={`${label}: ${value}`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`h-9 shrink-0 truncate rounded-lg border pl-2.5 pr-1 text-xs font-medium transition-colors cursor-pointer focus:outline-none ${width} ${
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

        <div className="flex flex-1 flex-wrap items-center justify-end gap-2 lg:flex-nowrap">
          <div className="min-w-40 flex-1 basis-full sm:basis-auto lg:max-w-64">
            <SearchInput placeholder="Search meetings" value={q} onChange={setQ} />
          </div>
          <FilterPill
            label="Status"
            width="w-32"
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
            width="w-28"
            value={chair}
            onChange={setChair}
            options={["All chairs", ...Array.from(new Set(base.map((m) => m.chair)))]}
          />
          <FilterPill
            label="Date"
            width="w-28"
            value={range}
            onChange={setRange}
            options={["All dates", "This month", "Upcoming"]}
          />
          <FilterPill
            label="Meeting type"
            width="w-28"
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

const holidayStyle: Record<Holiday["category"], { label: string; color: string }> = {
  Govt: { label: "Govt. holiday", color: "var(--st-overdue)" },
  Local: { label: "Local holiday", color: "var(--st-due)" },
  Optional: { label: "Optional holiday", color: "var(--st-progress)" },
};

/** The Government of Chhattisgarh holidays for one year, read through the portal. */
function useHolidays(year: number) {
  return useQuery({
    queryKey: ["holidays", year],
    queryFn: () => api<{ holidays: Holiday[]; fetchedAt: string | null }>("GET", `/holidays?year=${year}`),
    staleTime: 3600_000,
    retry: false,
  });
}

const holidayPill: Record<Holiday["category"], string> = {
  Govt: "bg-st-overdue-bg text-st-overdue",
  Local: "bg-st-due-bg text-st-due",
  Optional: "bg-st-progress-bg text-st-progress",
};
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** "30-11-2026" → "Monday, 30 November 2026" */
const longDate = (dmy: string, lang: string) =>
  new Date(Date.UTC(Number(dmy.slice(6)), Number(dmy.slice(3, 5)) - 1, Number(dmy.slice(0, 2)))).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

function HolidayChip({ h, name, compact = false }: { h: Holiday; name: string; compact?: boolean }) {
  const title = `${holidayStyle[h.category].label}: ${h.name}${h.nameHi ? ` · ${h.nameHi}` : ""}`;
  const cls = `inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 font-medium ${compact ? "text-[10px]" : "text-xs"} ${holidayPill[h.category]}`;
  const body = (
    <>
      <i className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: holidayStyle[h.category].color }} aria-hidden />
      <span className="truncate">{name}</span>
    </>
  );
  return h.letterUrl ? (
    <a href={h.letterUrl} target="_blank" rel="noopener noreferrer" title={`${title} (view order)`} className={`${cls} hover:underline`} onClick={(e) => e.stopPropagation()}>
      {body}
    </a>
  ) : (
    <span title={title} className={cls}>
      {body}
    </span>
  );
}

function MeetingChip({ m, compact = false }: { m: Meeting; compact?: boolean }) {
  return (
    <Link
      href={hrefFor(m)}
      title={`#${m.no} ${m.title} · ${m.time} · ${m.status}`}
      onClick={(e) => e.stopPropagation()}
      className={`flex min-w-0 flex-col rounded-md border-l-[3px] bg-subtle px-1.5 py-1 leading-tight hover:bg-primary-50 transition-colors ${compact ? "text-[10px]" : "text-xs"}`}
      style={{ borderLeftColor: statusColor[m.status] ?? "var(--primary-600)" }}
    >
      {/* Title first so a narrow day still shows which meeting it is; the time goes underneath */}
      <span className="truncate font-semibold text-t1">
        #{m.no} {m.title}
      </span>
      <span className="truncate tabular-nums text-t2">{m.time}</span>
    </Link>
  );
}

function CalendarView({ meetings }: { meetings: Meeting[] }) {
  const [mode, setMode] = useState<"month" | "week">("month");
  const { today } = usePortal();
  const { lang } = usePrefs();
  const [offset, setOffset] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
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
  // The days shown can cross into the next or previous year
  const years = [...new Set(shown.map((c) => Number(c.slice(6))))];
  const firstYear = useHolidays(years[0]);
  const lastYear = useHolidays(years[years.length - 1]);
  const holidays = [...(firstYear.data?.holidays ?? []), ...(years.length > 1 ? (lastYear.data?.holidays ?? []) : [])];
  const fetchedAt = firstYear.data?.fetchedAt;
  const holidayName = (h: Holiday) => (lang === "hi" && h.nameHi ? h.nameHi : h.name);

  // The day shown in the side panel: the one clicked, else today when it is in view, else the first day shown
  const selected = picked && shown.includes(picked) ? picked : shown.includes(today.date) ? today.date : mode === "month" ? first : week[0];
  const dayMeetings = meetings.filter((m) => m.date === selected);
  const dayHolidays = holidays.filter((h) => h.date === selected);
  const inView = holidays.filter((h) => (mode === "month" ? h.date.slice(3) === first.slice(3) : week.includes(h.date)));
  const meetingsInView = meetings.filter((m) => (mode === "month" ? m.date.slice(3) === first.slice(3) : week.includes(m.date)));
  const limit = mode === "month" ? 2 : 99;
  // From today on, soonest first, whatever month is in view
  const upcoming = meetings
    .filter((m) => dayNumber(m.date) >= dayNumber(today.date) && m.status !== "Proceedings Issued")
    .sort((a, b) => dayNumber(a.date) - dayNumber(b.date) || to24Hour(a.time).localeCompare(to24Hour(b.time)))
    .slice(0, 5);
  const go = (n: number) => {
    setOffset(n);
    setPicked(null);
  };

  return (
    <section aria-label="Meetings calendar" className="overflow-hidden rounded-2xl border border-bd bg-surface shadow-xs">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-bd px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label={mode === "month" ? "Previous month" : "Previous week"}
              onClick={() => go(offset - 1)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-t2 hover:bg-subtle hover:text-t1 transition-colors cursor-pointer"
            >
              <ChevronLeft size={18} aria-hidden />
            </button>
            <button
              type="button"
              aria-label={mode === "month" ? "Next month" : "Next week"}
              onClick={() => go(offset + 1)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-t2 hover:bg-subtle hover:text-t1 transition-colors cursor-pointer"
            >
              <ChevronRight size={18} aria-hidden />
            </button>
          </div>
          <div className="flex flex-col">
            <h2 className="text-lg font-bold leading-tight text-t1 sm:text-xl">
              {mode === "month" ? monthName.split(" ")[0] : `Week of ${week[0].slice(0, 5)}`}{" "}
              <span className="font-medium text-t3">{mode === "month" ? monthName.split(" ")[1] : week[0].slice(6)}</span>
            </h2>
            <span className="text-xs text-t2">
              {meetingsInView.length} meeting{meetingsInView.length === 1 ? "" : "s"} · {inView.length} holiday{inView.length === 1 ? "" : "s"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="s" disabled={offset === 0 && selected === today.date} onClick={() => go(0)}>
            Today
          </Button>
          <Tabs
            variant="segmented"
            tabs={[
              { id: "month", label: "Month" },
              { id: "week", label: "Week" },
            ]}
            value={mode}
            onChange={(m) => {
              setMode(m);
              go(0);
            }}
          />
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {/* Grid */}
        <div className="p-2 sm:p-4">
          <div className="grid grid-cols-7" role="grid" aria-label={mode === "month" ? monthName : `Week of ${week[0]}`}>
            {WEEKDAYS.map((d, i) => (
              <span
                key={d}
                role="columnheader"
                className={`pb-2 text-center text-[11px] font-semibold uppercase tracking-wider ${i === 0 ? "text-st-overdue" : "text-t3"}`}
              >
                {d}
              </span>
            ))}
            {shown.map((c, i) => {
              const ms = meetings.filter((x) => x.date === c);
              const hs = holidays.filter((h) => h.date === c);
              const govt = hs.some((h) => h.category === "Govt");
              const outside = mode === "month" && c.slice(3) !== first.slice(3);
              const isToday = c === today.date;
              const isSelected = c === selected;
              const weekend = i % 7 === 0 || i % 7 === 6;
              const items = hs.length + ms.length;
              return (
                <div
                  key={c}
                  role="gridcell"
                  aria-selected={isSelected}
                  tabIndex={0}
                  onClick={() => setPicked(c)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setPicked(c))}
                  className={`group relative m-0.5 flex cursor-pointer flex-col gap-1 rounded-xl p-1.5 transition-colors sm:p-2 ${
                    mode === "week" ? "min-h-44" : "min-h-16 sm:min-h-28"
                  } ${
                    isSelected
                      ? "bg-primary-50 ring-2 ring-primary-500"
                      : govt && !outside
                        ? "bg-st-overdue-bg/40 hover:bg-st-overdue-bg/60"
                        : weekend && !outside
                          ? "bg-subtle/60 hover:bg-subtle"
                          : "hover:bg-subtle/70"
                  } ${outside ? "opacity-45" : ""}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                        isToday ? "bg-primary-600 text-on-primary shadow-sm" : govt ? "text-st-overdue" : "text-t1"
                      }`}
                    >
                      {Number(c.slice(0, 2))}
                    </span>
                    {/* A star marks every day with a meeting scheduled */}
                    {ms.length > 0 && (
                      <span
                        className="inline-flex items-center gap-0.5 text-st-due"
                        title={`${ms.length} meeting${ms.length === 1 ? "" : "s"} scheduled`}
                        aria-label={`${ms.length} meeting${ms.length === 1 ? "" : "s"} scheduled`}
                      >
                        <Star size={16} aria-hidden />
                        {ms.length > 1 && <span className="text-[10px] font-bold tabular-nums">{ms.length}</span>}
                      </span>
                    )}
                    {mode === "week" && ms.length === 0 && <span className="text-[10px] font-medium text-t3">{c.slice(3, 5)}/{c.slice(8)}</span>}
                  </div>

                  {/* Phones: holiday dots only (meetings have the star); the side panel lists the day */}
                  {hs.length > 0 && (
                    <div className="flex flex-wrap gap-0.5 sm:hidden" aria-hidden>
                      {hs.map((h) => (
                        <i key={h.name} className="h-1.5 w-1.5 rounded-full" style={{ background: holidayStyle[h.category].color }} />
                      ))}
                    </div>
                  )}

                  <div className="hidden min-w-0 flex-col gap-1 sm:flex">
                    {hs.slice(0, limit).map((h) => (
                      <HolidayChip key={h.name} h={h} name={holidayName(h)} compact />
                    ))}
                    {ms.slice(0, Math.max(0, limit - Math.min(hs.length, limit))).map((m) => (
                      <MeetingChip key={m.id} m={m} compact />
                    ))}
                    {items > limit && (
                      <span className="px-1 text-[10px] font-semibold text-primary-700">+{items - limit} more</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-bd pt-3 text-[11px] text-t2">
            <span className="inline-flex items-center gap-1 font-semibold text-t1">
              <Star size={14} className="text-st-due" aria-hidden /> Meeting scheduled
            </span>
            {(Object.keys(holidayStyle) as Holiday["category"][]).map((k) => (
              <span key={k} className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 ${holidayPill[k]}`}>
                <i className="h-1.5 w-1.5 rounded-full" style={{ background: holidayStyle[k].color }} aria-hidden /> {holidayStyle[k].label}
              </span>
            ))}
          </div>
        </div>

        {/* Side panel */}
        <aside className="flex flex-col gap-5 border-t border-bd bg-subtle/40 p-4 lg:border-l lg:border-t-0">
          <div className="flex flex-col gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-t3">{selected === today.date ? "Today" : "Selected day"}</p>
              <h3 className="text-sm font-bold text-t1">{longDate(selected, lang)}</h3>
            </div>
            {dayHolidays.length === 0 && dayMeetings.length === 0 ? (
              <p className="rounded-lg border border-dashed border-bd-strong px-3 py-4 text-center text-xs text-t2">No meetings or holidays.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {dayHolidays.map((h) => (
                  <HolidayChip key={h.name} h={h} name={holidayName(h)} />
                ))}
                {dayMeetings.map((m) => (
                  <Link
                    key={m.id}
                    href={hrefFor(m)}
                    className="flex flex-col gap-1 rounded-xl border border-bd bg-surface p-3 shadow-2xs hover:border-primary-500 transition-colors"
                  >
                    <span className="flex items-center justify-between gap-2 text-xs">
                      <strong className="inline-flex items-center gap-1 tabular-nums text-t1">
                        <Star size={14} className="text-st-due" aria-hidden /> {m.time}
                      </strong>
                      <MeetingStatusChip status={m.status} />
                    </span>
                    <span className="text-sm font-semibold text-t1">
                      #{m.no} {m.title}
                    </span>
                    <span className="text-xs text-t2">{m.venue}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-t3">Upcoming meetings</p>
            {upcoming.length === 0 ? (
              <p className="text-xs text-t2">No meetings scheduled from today.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {upcoming.map((m) => (
                  <li key={m.id}>
                    <Link href={hrefFor(m)} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-surface transition-colors">
                      <span className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg bg-primary-50 leading-none text-primary-700">
                        <span className="text-sm font-bold tabular-nums">{Number(m.date.slice(0, 2))}</span>
                        <span className="text-[9px] font-semibold uppercase">
                          {new Date(Date.UTC(2000, Number(m.date.slice(3, 5)) - 1, 1)).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })}
                        </span>
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-xs font-semibold text-t1">
                          #{m.no} {m.title}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-t2">
                          <Star size={12} className="shrink-0 text-st-due" aria-hidden />
                          <span className="truncate">
                            {m.date === today.date ? "Today" : WEEKDAYS[(dayNumber(m.date) + 4) % 7]} · {m.time}
                          </span>
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-t3">
              Holidays this {mode === "month" ? "month" : "week"}
            </p>
            {inView.length === 0 ? (
              <p className="text-xs text-t2">None.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {inView.map((h) => (
                  <li key={`${h.date}${h.name}`}>
                    <button
                      type="button"
                      onClick={() => setPicked(h.date)}
                      className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-surface transition-colors cursor-pointer"
                    >
                      <span className={`flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg leading-none ${holidayPill[h.category]}`}>
                        <span className="text-sm font-bold tabular-nums">{Number(h.date.slice(0, 2))}</span>
                        <span className="text-[9px] font-semibold uppercase">{WEEKDAYS[(dayNumber(h.date) + 4) % 7]}</span>
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-xs font-medium text-t1">{holidayName(h)}</span>
                        <span className="text-[11px] text-t3">{holidayStyle[h.category].label}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <p className="mt-auto text-[10px] leading-relaxed text-t3">
            {firstYear.isPending
              ? "Loading holidays…"
              : firstYear.isError
                ? "Holidays could not be loaded. Meetings are shown without them."
                : !fetchedAt
                  ? "No holidays stored for this year yet. The administrator loads them with npm run holidays:sync."
                  : `Holidays: Government of Chhattisgarh calendar (cgstate.gov.in), read ${fetchedAt}.`}
          </p>
        </aside>
      </div>
    </section>
  );
}
