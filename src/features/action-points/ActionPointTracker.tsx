"use client";

import { useActionPoints, useChange, usePortal } from "@/providers/PortalProvider";
import { api } from "@/lib/apiClient";
import { addDays, dayNumber, toDmy, toIso } from "@/lib/dates";
import type { PortalActionPoint, SavedView } from "@/types/portal";
import Link from "@/components/ui/AppLink";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bell,
  BookmarkPlus,
  CalendarDays,
  CalendarRange,
  Columns3,
  Download,
  FileSpreadsheet,
  Inbox,
  Lock,
  RotateCcw,
  Rows3,
  Table2,
  UserCog,
  X,
} from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, EmptyState, PageHeader } from "@/components/ui/Card";
import { DaysBadge, DeptTag, PriorityChip, StatusChip } from "@/components/ui/Chips";
import ActionPointDrawer from "@/components/records/ActionPointDrawer";
import { Input, SearchInput, Select } from "@/components/ui/Form";
import { Modal, Tabs } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";
import { searchable } from "@/i18n/translate";
import { downloadCsv } from "@/lib/csv";
import type { ActionPoint, ActionStatus, Role } from "@/types/domain";

type View = "all" | "overdue" | "week" | "escalated" | "extension" | "completed";
type SortKey = "id" | "title" | "deadline" | "dept" | "officer" | "ageing" | "status" | "priority" | "updated";
type Col = "dept" | "officer" | "deadline" | "ageing" | "status" | "priority" | "updated" | "stage";

const columns: { id: Col; label: string }[] = [
  { id: "dept", label: "Department" },
  { id: "officer", label: "Responsible officer" },
  { id: "deadline", label: "Deadline" },
  { id: "ageing", label: "Ageing" },
  { id: "status", label: "Status" },
  { id: "priority", label: "Priority" },
  { id: "updated", label: "Last update" },
  { id: "stage", label: "Lifecycle" },
];
const rank = { Urgent: 0, High: 1, Normal: 2 };

const views: { id: View; label: string; match: (a: ActionPoint) => boolean }[] = [
  { id: "all", label: "All", match: () => true },
  { id: "overdue", label: "Overdue", match: (a) => a.daysLeft < 0 && a.status !== "Completed" },
  { id: "week", label: "Due This Week", match: (a) => a.daysLeft >= 0 && a.daysLeft <= 7 && a.status !== "Completed" },
  { id: "escalated", label: "Escalated", match: (a) => a.status === "Escalated" },
  { id: "extension", label: "Extensions", match: (a) => a.status === "Extension Requested" },
  { id: "completed", label: "Completed", match: (a) => a.status === "Completed" },
];

const kanbanCols: { status: ActionStatus; match: (a: ActionPoint) => boolean }[] = [
  { status: "Not Started", match: (a) => a.status === "Not Started" },
  {
    status: "In Progress",
    match: (a) => ["In Progress", "Extension Requested", "Extension Approved"].includes(a.status),
  },
  { status: "Overdue", match: (a) => a.status === "Overdue" },
  { status: "Escalated", match: (a) => a.status === "Escalated" },
  { status: "Completed", match: (a) => a.status === "Completed" },
];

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
      className={`h-9 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/25 ${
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

export default function ActionPointTracker({ onlyDept, role }: { onlyDept?: string; role: Role }) {
  const { departments, content, views: savedViews, today, deptById } = usePortal();
  const run = useChange();
  const toast = useToast();
  const all = useActionPoints(onlyDept);
  const [open, setOpen] = useState<string | null>(null);
  const [meeting, setMeeting] = useState("All meetings");
  const [officer, setOfficer] = useState("All officers");
  const [hidden, setHidden] = useState<Col[]>(["stage"]);
  const [colOpen, setColOpen] = useState(false);
  const [bulk, setBulk] = useState<null | "deadline" | "reassign" | "close">(null);
  const [newDate, setNewDate] = useState(toIso(addDays(today.date, 25)));
  const [assignee, setAssignee] = useState(content.assignees[0] ?? "");
  const [viewName, setViewName] = useState<string | null>(null);
  const show = (c: Col) => !hidden.includes(c);
  const canClose = role === "section" || role === "chair";
  const [view, setView] = useState<View>("all");
  const [mode, setMode] = useState<"table" | "kanban" | "calendar">("table");
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("All departments");
  const [status, setStatus] = useState("All statuses");
  const [priority, setPriority] = useState("Any priority");
  const [source, setSource] = useState("All sources");
  const [range, setRange] = useState("Any deadline");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "deadline", dir: 1 });
  const [selected, setSelected] = useState<string[]>([]);
  const [perPage, setPerPage] = useState(10);
  const [pageNo, setPageNo] = useState(1);
  const [dense, setDense] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const v = params.get("view");
    const dp = departments.find((x) => x.id === params.get("dept"));
    if (dp && !onlyDept) setDept(dp.name);
    const src = params.get("source");
    if (src) setSource(src);
    const text = params.get("q");
    if (text) setQ(text);
    if (v === "pending") setStatus("In Progress");
    else if (views.some((x) => x.id === v)) setView(v as View);
  }, [onlyDept, departments]);

  const rows = useMemo(() => {
    const v = views.find((x) => x.id === view)!;
    const list = all.filter(
      (a) =>
        v.match(a) &&
        (range === "Any deadline" ||
          (range === "Overdue only"
            ? a.daysLeft < 0 && a.status !== "Completed"
            : a.daysLeft >= 0 && a.daysLeft <= (range === "This week" ? 7 : 30))) &&
        (dept === "All departments" || deptById(a.dept).name === dept) &&
        (status === "All statuses" || a.status === status) &&
        (meeting === "All meetings" || a.meeting.startsWith(meeting)) &&
        (officer === "All officers" || a.officer.name === officer) &&
        (priority === "Any priority" || a.priority === priority) &&
        (source === "All sources" || a.source === source) &&
        `${a.id} ${searchable(a.title)} ${searchable(a.officer.name)} ${a.fileNo}`
          .toLowerCase()
          .includes(q.toLowerCase()),
    );
    const val = (a: PortalActionPoint): string | number =>
      sort.key === "deadline"
        ? dayNumber(a.deadline)
        : sort.key === "dept"
          ? deptById(a.dept).short
          : sort.key === "officer"
            ? a.officer.name
            : sort.key === "ageing"
              ? a.daysLeft
              : sort.key === "priority"
                ? rank[a.priority]
                : sort.key === "updated"
                  ? dayNumber(a.updated)
                  : sort.key === "status"
                    ? a.status
                    : sort.key === "title"
                      ? a.title
                      : a.id;
    return list.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * sort.dir);
  }, [all, view, dept, status, priority, source, range, meeting, officer, q, sort, deptById]);

  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  const pageRows = rows.slice((pageNo - 1) * perPage, pageNo * perPage);
  const filtered =
    q ||
    dept !== "All departments" ||
    status !== "All statuses" ||
    priority !== "Any priority" ||
    source !== "All sources" ||
    range !== "Any deadline" ||
    meeting !== "All meetings" ||
    officer !== "All officers";
  const allOnPage = pageRows.length > 0 && pageRows.every((r) => selected.includes(r.id));

  const reset = () => {
    setQ("");
    setDept("All departments");
    setStatus("All statuses");
    setPriority("Any priority");
    setSource("All sources");
    setRange("Any deadline");
    setMeeting("All meetings");
    setOfficer("All officers");
    setPageNo(1);
  };

  const applyView = (v: SavedView) => {
    setView(views.some((x) => x.id === v.view) ? (v.view as View) : "all");
    setQ(v.q);
    setDept(onlyDept ? "All departments" : v.dept);
    setStatus(v.status);
    setPriority(v.priority);
    setSource(v.source);
    setRange(v.range);
    setMeeting(v.meeting);
    setOfficer(v.officer);
    setPageNo(1);
  };

  const exportRows = (list: PortalActionPoint[]) => {
    downloadCsv("action-points.csv", [
      [
        "ID",
        "Action",
        "Department",
        "Officer",
        "Deadline",
        "Days left",
        "Status",
        "Priority",
        "Lifecycle",
        "Meeting",
        "File no.",
        "Last update",
      ],
      ...list.map((a) => [
        a.id,
        a.title,
        deptById(a.dept).name,
        a.officer.name,
        a.deadline,
        a.daysLeft,
        a.status,
        a.priority,
        a.stage,
        a.meeting,
        a.fileNo,
        a.updated,
      ]),
    ]);
    toast(`${list.length} action points exported`);
  };

  const chosen = all.filter((a) => selected.includes(a.id));
  const closable = chosen.filter((a) => a.stage === "Completed Pending Verification");

  const SortTh = ({ k, label }: { k: SortKey; label: string }) => (
    <th scope="col" aria-sort={sort.key === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className="px-3 py-3">
      <button
        type="button"
        onClick={() => setSort({ key: k, dir: sort.key === k ? ((-sort.dir) as 1 | -1) : 1 })}
        className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-t2 hover:text-t1 cursor-pointer"
      >
        {label}
        {sort.key === k ? (
          sort.dir === 1 ? (
            <ArrowUp size={13} aria-hidden />
          ) : (
            <ArrowDown size={13} aria-hidden />
          )
        ) : (
          <ArrowUpDown size={13} className="text-t3" aria-hidden />
        )}
      </button>
    </th>
  );

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={onlyDept ? "My TL Action Points" : "TL Pendency Register"}
        description={
          onlyDept
            ? `Only ${deptById(onlyDept).name} items are shown.`
            : "Every Time-Limit instruction, accountable department, ageing, and compliance status."
        }
        actions={
          <>
            <Button variant="secondary" icon={FileSpreadsheet} onClick={() => exportRows(rows)}>
              Export Excel
            </Button>
            <Button variant="secondary" icon={Download} onClick={() => window.print()}>
              Print / PDF
            </Button>
          </>
        }
      />

      {/* Views & Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          tabs={views.map((v) => ({ id: v.id, label: v.label, count: all.filter(v.match).length }))}
          value={view}
          onChange={(v) => {
            setView(v);
            setPageNo(1);
            setSelected([]);
          }}
        />
        <Tabs
          variant="segmented"
          tabs={[
            {
              id: "table",
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <Table2 size={14} aria-hidden /> Table
                </span>
              ),
            },
            {
              id: "kanban",
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <Columns3 size={14} aria-hidden /> Kanban
                </span>
              ),
            },
            {
              id: "calendar",
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays size={14} aria-hidden /> Calendar
                </span>
              ),
            },
          ]}
          value={mode}
          onChange={setMode}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-bd bg-surface p-3 shadow-2xs">
        <div className="min-w-60 flex-1">
          <SearchInput
            placeholder="Search ID, title, officer or file no."
            value={q}
            onChange={(v) => {
              setQ(v);
              setPageNo(1);
            }}
          />
        </div>
        {!onlyDept && (
          <FilterPill
            label="Department"
            value={dept}
            onChange={setDept}
            options={["All departments", ...departments.map((d) => d.name)]}
          />
        )}
        <FilterPill
          label="Status"
          value={status}
          onChange={setStatus}
          options={["All statuses", "Not Started", "In Progress", "Overdue", "Escalated", "Extension Requested", "Completed"]}
        />
        <FilterPill
          label="Priority"
          value={priority}
          onChange={setPriority}
          options={["Any priority", "Normal", "High", "Urgent"]}
        />
        <FilterPill
          label="Source type"
          value={source}
          onChange={setSource}
          options={["All sources", "TL meeting", "Govt letter", "Petition", "Court case", "VIP reference"]}
        />
        <FilterPill
          label="Deadline range"
          value={range}
          onChange={setRange}
          options={["Any deadline", "This week", "This month", "Overdue only"]}
        />
        <FilterPill
          label="Meeting"
          value={meeting}
          onChange={setMeeting}
          options={["All meetings", ...Array.from(new Set(all.map((a) => a.meeting.split(" ")[0]))).sort().reverse()]}
        />
        <FilterPill
          label="Officer"
          value={officer}
          onChange={setOfficer}
          options={["All officers", ...Array.from(new Set(all.map((a) => a.officer.name))).sort()]}
        />
        {filtered && (
          <Button size="s" variant="ghost" icon={RotateCcw} onClick={reset}>
            Reset
          </Button>
        )}
        {Object.keys(savedViews).length > 0 && (
          <select
            aria-label="Saved views"
            value=""
            onChange={(e) => {
              const v = savedViews[e.target.value];
              if (v) applyView(v);
            }}
            className="h-9 rounded-lg border border-bd bg-subtle px-2.5 text-xs font-medium text-t1 cursor-pointer"
          >
            <option value="">Saved views</option>
            {Object.keys(savedViews).map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        )}
        <Button size="s" variant="ghost" icon={BookmarkPlus} onClick={() => setViewName("")}>
          Save view
        </Button>
      </div>

      {/* Bulk Bar */}
      {selected.length > 0 && (
        <div
          role="region"
          aria-label="Bulk actions"
          className="flex flex-wrap items-center gap-2 rounded-xl border border-primary-200 bg-primary-50/70 px-4 py-2.5"
        >
          <span className="text-sm font-semibold text-primary-700 mr-2">{selected.length} selected</span>
          <Button
            size="s"
            variant="secondary"
            icon={Bell}
            onClick={async () =>
              (await run(() => api("POST", "/messages/remind", { actionPoints: selected }))) &&
              toast(`Reminder sent for ${selected.length} action points`)
            }
          >
            Send reminder
          </Button>
          {!onlyDept && (
            <>
              <Button size="s" variant="secondary" icon={UserCog} onClick={() => setBulk("reassign")}>
                Reassign
              </Button>
              <Button size="s" variant="secondary" icon={CalendarRange} onClick={() => setBulk("deadline")}>
                Change deadline
              </Button>
            </>
          )}
          <Button size="s" variant="secondary" icon={Download} onClick={() => exportRows(chosen)}>
            Export
          </Button>
          {canClose && (
            <Button size="s" variant="secondary" icon={Lock} onClick={() => setBulk("close")}>
              Close
            </Button>
          )}
          <Button size="s" variant="ghost" icon={X} onClick={() => setSelected([])}>
            Clear
          </Button>
        </div>
      )}

      {/* Content */}
      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={Inbox}
            title="No action points here"
            text="Nothing matches this view and these filters."
            action={
              filtered ? (
                <Button variant="secondary" onClick={reset}>
                  Reset filters
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : mode === "table" ? (
        <Card pad={false}>
          <div className="overflow-x-auto">
            <table className={`w-full text-left ${dense ? "text-xs" : "text-sm"}`}>
              <thead className="border-b border-bd bg-subtle/60">
                <tr>
                  <th scope="col" className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      checked={allOnPage}
                      aria-label="Select all on this page"
                      onChange={(e) =>
                        setSelected(
                          e.target.checked
                            ? Array.from(new Set([...selected, ...pageRows.map((r) => r.id)]))
                            : selected.filter((id) => !pageRows.some((r) => r.id === id)),
                        )
                      }
                      className="h-4 w-4 rounded border-bd-strong accent-primary-600 cursor-pointer"
                    />
                  </th>
                  <SortTh k="id" label="ID" />
                  <SortTh k="title" label="Action" />
                  {show("dept") && <SortTh k="dept" label="Department" />}
                  {show("officer") && <SortTh k="officer" label="Officer" />}
                  {show("deadline") && <SortTh k="deadline" label="Deadline" />}
                  {show("ageing") && <SortTh k="ageing" label="Ageing" />}
                  {show("status") && <SortTh k="status" label="Status" />}
                  {show("priority") && <SortTh k="priority" label="Priority" />}
                  {show("updated") && <SortTh k="updated" label="Last update" />}
                  {show("stage") && (
                    <th scope="col" className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-t2">
                      Lifecycle
                    </th>
                  )}
                  <th scope="col" className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-t2">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bd">
                {pageRows.map((a) => {
                  const d = deptById(a.dept);
                  const sel = selected.includes(a.id);
                  const padY = dense ? "py-2" : "py-3";
                  return (
                    <tr
                      key={a.id}
                      onClick={() => setOpen(a.id)}
                      className={`cursor-pointer transition-colors ${
                        sel ? "bg-primary-50/60" : "hover:bg-subtle/60"
                      }`}
                    >
                      <td className={`px-3 ${padY}`} onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={sel}
                          aria-label={`Select ${a.id}`}
                          onChange={(e) =>
                            setSelected(e.target.checked ? [...selected, a.id] : selected.filter((x) => x !== a.id))
                          }
                          className="h-4 w-4 rounded border-bd-strong accent-primary-600 cursor-pointer"
                        />
                      </td>
                      <td className={`px-3 ${padY} font-mono text-xs whitespace-nowrap`}>
                        <Link
                          href={`/actions/${a.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-semibold text-primary-600 hover:underline"
                        >
                          {a.id}
                        </Link>
                      </td>
                      <td className={`px-3 ${padY} min-w-44`}>
                        <span className="font-medium text-t1 line-clamp-2">{a.title}</span>
                      </td>
                      {show("dept") && (
                        <td className={`px-3 ${padY} whitespace-nowrap`}>
                          <DeptTag name={d.short} color={d.color} />
                        </td>
                      )}
                      {show("officer") && <td className={`px-3 ${padY} whitespace-nowrap text-t1`}>{a.officer.name}</td>}
                      {show("deadline") && (
                        <td className={`px-3 ${padY} whitespace-nowrap tabular-nums text-t1`}>{a.deadline}</td>
                      )}
                      {show("ageing") && (
                        <td className={`px-3 ${padY} whitespace-nowrap`}>
                          {a.stage === "Closed" ? <span className="text-t3">—</span> : <DaysBadge days={a.daysLeft} />}
                        </td>
                      )}
                      {show("status") && (
                        <td className={`px-3 ${padY} whitespace-nowrap`}>
                          <StatusChip status={a.status} size="s" />
                        </td>
                      )}
                      {show("priority") && (
                        <td className={`px-3 ${padY} whitespace-nowrap`}>
                          {a.priority === "Normal" ? (
                            <span className="text-xs text-t2">Normal</span>
                          ) : (
                            <PriorityChip priority={a.priority} />
                          )}
                        </td>
                      )}
                      {show("updated") && (
                        <td className={`px-3 ${padY} whitespace-nowrap text-xs text-t2 tabular-nums`}>{a.updated}</td>
                      )}
                      {show("stage") && <td className={`px-3 ${padY} text-xs text-t2`}>{a.stage}</td>}
                      <td className={`px-3 ${padY} text-right whitespace-nowrap`} onClick={(e) => e.stopPropagation()}>
                        <Button size="s" variant="ghost" onClick={() => setOpen(a.id)}>
                          View
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination & Table Controls */}
          <div className="relative flex flex-wrap items-center gap-3 border-t border-bd bg-subtle/40 px-4 py-3 text-xs text-t2">
            <span className="tabular-nums">
              {(pageNo - 1) * perPage + 1}–{Math.min(rows.length, pageNo * perPage)} of {rows.length}
            </span>
            <label className="inline-flex items-center gap-1.5">
              Rows
              <select
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPageNo(1);
                }}
                aria-label="Rows per page"
                className="h-7 rounded border border-bd bg-surface px-1.5 text-xs text-t1 cursor-pointer"
              >
                {[10, 25, 50].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setDense(!dense)}
              aria-pressed={dense}
              className="inline-flex h-7 items-center gap-1.5 rounded border border-bd bg-surface px-2.5 font-medium text-t1 hover:bg-sunken cursor-pointer"
            >
              <Rows3 size={14} aria-hidden /> {dense ? "Comfortable" : "Compact"}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setColOpen((v) => !v)}
                aria-haspopup="menu"
                className="inline-flex h-7 items-center gap-1.5 rounded border border-bd bg-surface px-2.5 font-medium text-t1 hover:bg-sunken cursor-pointer"
              >
                <Columns3 size={14} aria-hidden /> Columns
              </button>
              {colOpen && (
                <div className="absolute bottom-9 left-0 z-20 w-48 rounded-xl border border-bd bg-surface p-2 shadow-xl">
                  {columns.map((c) => (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-t1 hover:bg-sunken"
                    >
                      <input
                        type="checkbox"
                        checked={show(c.id)}
                        onChange={() =>
                          setHidden((h) => (h.includes(c.id) ? h.filter((x) => x !== c.id) : [...h, c.id]))
                        }
                        className="h-3.5 w-3.5 accent-primary-600"
                      />
                      {c.label}
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="ml-auto flex items-center gap-1">
              <Button size="s" variant="ghost" disabled={pageNo === 1} onClick={() => setPageNo(pageNo - 1)}>
                Previous
              </Button>
              {Array.from({ length: pages }, (_, i) => (
                <Button
                  key={i}
                  size="s"
                  variant={pageNo === i + 1 ? "primary" : "ghost"}
                  onClick={() => setPageNo(i + 1)}
                >
                  {i + 1}
                </Button>
              ))}
              <Button size="s" variant="ghost" disabled={pageNo === pages} onClick={() => setPageNo(pageNo + 1)}>
                Next
              </Button>
            </div>
          </div>
        </Card>
      ) : mode === "kanban" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {kanbanCols.map((c) => {
            const items = rows.filter(c.match);
            return (
              <section
                key={c.status}
                aria-label={c.status}
                className="flex flex-col gap-2.5 rounded-xl border border-bd bg-subtle/60 p-3"
              >
                <header className="flex items-center justify-between">
                  <StatusChip status={c.status} />
                  <span className="text-xs font-semibold text-t2 tabular-nums">{items.length}</span>
                </header>
                <div className="flex flex-col gap-2">
                  {items.map((a) => {
                    const d = deptById(a.dept);
                    return (
                      <Link
                        key={a.id}
                        href={`/actions/${a.id}`}
                        className="flex flex-col gap-2 rounded-xl border border-bd bg-surface p-3 shadow-2xs hover:border-primary-500/40 hover:shadow-sm transition-all"
                      >
                        <span className="font-mono text-[11px] text-t3">{a.id}</span>
                        <span className="text-xs font-semibold text-t1 line-clamp-2">{a.title}</span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <DeptTag name={d.short} color={d.color} />
                          {a.priority !== "Normal" && <PriorityChip priority={a.priority} />}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-t2 pt-1 border-t border-bd/60">
                          <span className="tabular-nums">{a.deadline}</span>
                          {a.status !== "Completed" && <DaysBadge days={a.daysLeft} />}
                        </div>
                      </Link>
                    );
                  })}
                  {items.length === 0 && <p className="p-2 text-xs text-t3">No items</p>}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <Card title="Deadlines · November – December 2026">
          <div className="divide-y divide-bd">
            {Array.from(new Set(rows.map((r) => r.deadline)))
              .sort((a, b) => dayNumber(a) - dayNumber(b))
              .map((date) => (
                <div key={date} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start">
                  <div className="flex h-12 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-bd bg-subtle">
                    <strong className="text-base font-bold leading-none text-t1 tabular-nums">{date.slice(0, 2)}</strong>
                    <span className="text-[11px] font-medium text-t2">
                      {date.slice(3, 5) === "11"
                        ? "Nov"
                        : date.slice(3, 5) === "12"
                          ? "Dec"
                          : date.slice(3, 5) === "10"
                            ? "Oct"
                            : "Sep"}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    {rows
                      .filter((r) => r.deadline === date)
                      .map((a) => (
                        <Link
                          key={a.id}
                          href={`/actions/${a.id}`}
                          className="flex flex-wrap items-center gap-3 rounded-xl border border-bd bg-surface px-3.5 py-2.5 hover:border-primary-500/40 transition-colors"
                        >
                          <span className="flex-1 text-sm font-medium text-t1">{a.title}</span>
                          <DeptTag name={deptById(a.dept).short} color={deptById(a.dept).color} />
                          <StatusChip status={a.status} size="s" />
                        </Link>
                      ))}
                  </div>
                </div>
              ))}
          </div>
        </Card>
      )}

      {/* Save View Modal */}
      <Modal
        open={viewName !== null}
        onClose={() => setViewName(null)}
        size="s"
        title="Save this view"
        footer={
          <>
            <Button variant="secondary" onClick={() => setViewName(null)}>
              Cancel
            </Button>
            <Button
              disabled={!viewName?.trim()}
              onClick={async () => {
                const name = (viewName ?? "").trim();
                if (
                  !(await run(() =>
                    api("PUT", `/saved-views/${encodeURIComponent(name)}`, {
                      view,
                      q,
                      dept,
                      status,
                      priority,
                      source,
                      range,
                      meeting,
                      officer,
                    }),
                  ))
                )
                  return;
                setViewName(null);
                toast(`View “${name}” saved`);
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <Input
          label="Name"
          required
          maxLength={40}
          value={viewName ?? ""}
          onChange={(e) => setViewName(e.target.value)}
          helper="Keeps the tab, search and filters you have set now."
        />
      </Modal>

      <ActionPointDrawer id={open} onClose={() => setOpen(null)} onlyDept={onlyDept} />

      {/* Bulk Modal */}
      <Modal
        open={bulk !== null}
        onClose={() => setBulk(null)}
        size="s"
        title={bulk === "deadline" ? "Change deadline" : bulk === "reassign" ? "Reassign" : "Close action points"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setBulk(null)}>
              Cancel
            </Button>
            <Button
              disabled={bulk === "close" && closable.length === 0}
              onClick={async () => {
                const dmy = toDmy(newDate);
                const ids = bulk === "close" ? closable.map((a) => a.id) : selected;
                const body =
                  bulk === "deadline"
                    ? { action: bulk, ids, deadline: dmy }
                    : bulk === "reassign"
                      ? { action: bulk, ids, officer: assignee }
                      : { action: "close", ids };
                if (!(await run(() => api("POST", "/action-points/bulk", body)))) return;
                toast(
                  bulk === "deadline"
                    ? `Deadline changed to ${dmy} for ${ids.length} items`
                    : bulk === "reassign"
                      ? `${ids.length} items reassigned to ${assignee}`
                      : `${ids.length} closed`,
                );
                setSelected([]);
                setBulk(null);
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        {bulk === "deadline" && (
          <Input
            label="New deadline"
            type="date"
            min={toIso(today.date)}
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            helper="The change and the earlier date are kept in the audit trail."
          />
        )}
        {bulk === "reassign" && (
          <Select
            label="New responsible officer"
            options={content.assignees}
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
          />
        )}
        {bulk === "close" && (
          <p className="text-sm text-t1">
            {closable.length} of {chosen.length} selected are “Completed Pending Verification” and can be closed. The
            rest are left unchanged.
          </p>
        )}
      </Modal>
    </div>
  );
}
