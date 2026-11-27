import type { PortalData } from "@/types/portal";

export type Row = (string | number)[];
type Chart =
  | { kind: "bars"; title: string; series: { label: string; color: string }[]; rows: { label: string; values: number[] }[] }
  | { kind: "line"; title: string; labels: string[]; series: { label: string; color: string; data: number[] }[] }
  | { kind: "heat"; title: string; cols: string[]; rows: { label: string; values: number[] }[] };
export type Report = { kpis?: [string, string][]; charts: Chart[]; head: string[]; rows: Row[] };

const green = "var(--st-completed-fill)";
const blue = "var(--st-progress-fill)";
const red = "var(--st-overdue-fill)";
const purple = "var(--st-escalated-fill)";

const count = <T,>(list: T[], key: (x: T) => string) => {
  const m = new Map<string, T[]>();
  list.forEach((x) => m.set(key(x), [...(m.get(key(x)) ?? []), x]));
  return [...m.entries()];
};

const dayNo = (dmy: string) => {
  const [d, m, y] = dmy.split("-").map(Number);
  return y * 10000 + m * 100 + d;
};
const starts: Record<string, number> = { month: 20261101, quarter: 20261001, year: 20260401 };
/** Department totals have no history in the sample, so those reports show the position today. */
export const snapshot = ["pendency", "ageing", "index", "extension", "reminder", "closure", "recurring"];
const lastMeetings: Record<string, number> = { month: 3, quarter: 7, year: 12 };

/** Figures, charts and table for one report. */
/** Reminders by channel, from the notification log. */
const counted = (w: PortalData): [string, number, number, number, number][] =>
  Array.from(new Set(w.notes.map((n) => n.channel))).map((c) => {
    const mine = w.notes.filter((n) => n.channel === c);
    const failed = mine.filter((n) => n.status === "Failed").length;
    return [c, mine.length, mine.length - failed, mine.filter((n) => n.status === "Read").length, failed];
  });

export function buildReport(w: PortalData, id: string, dept: string, range: string): Report {
  const { departments, meetings, actionPoints, office } = w;
  const { trend } = w.content;
  const n = lastMeetings[range];
  const inRange = (dmy: string) => dayNo(dmy) >= starts[range];
  const ds = departments.filter((d) => dept === "All departments" || d.name === dept);
  const ids = new Set(ds.map((d) => d.id));
  const aps = actionPoints.filter((a) => ids.has(a.dept) && (snapshot.includes(id) || inRange(a.meeting.split("· ")[1])));
  const byPending = [...ds].sort((a, b) => b.pending - a.pending);
  const late = (a: { daysLeft: number; status: string }) => a.daysLeft < 0 && a.status !== "Completed";
  const tally = (list: typeof aps) => [list.filter((a) => a.status === "Completed").length, list.filter((a) => a.status !== "Completed" && !late(a)).length, list.filter(late).length];
  const cpo = [
    { label: "Completed", color: green },
    { label: "Pending", color: blue },
    { label: "Overdue", color: red },
  ];
  const grouped = (key: (a: (typeof aps)[number]) => string, name: string): Report => {
    const g = count(aps, key).map(([k, l]) => ({ k, v: tally(l), n: l.length }));
    return {
      charts: g.length ? [{ kind: "bars", title: `Action points by ${name.toLowerCase()}`, series: cpo, rows: g.map((x) => ({ label: x.k, values: x.v })) }] : [],
      head: [name, "Total", "Completed", "Pending", "Overdue"],
      rows: g.map((x) => [x.k, x.n, ...x.v]),
    };
  };

  switch (id) {
    case "ageing":
      return {
        charts: [{ kind: "heat", title: "Pending items by age in days", cols: ["0–15", "16–30", "31–60", "60+"], rows: byPending.slice(0, 12).map((d) => ({ label: d.short, values: d.ageing })) }],
        head: ["Department", "0–15 days", "16–30 days", "31–60 days", "60+ days"],
        rows: byPending.map((d) => [d.name, ...d.ageing]),
      };
    case "meeting":
      return grouped((a) => a.meeting.split(" ")[0], "Meeting");
    case "officer":
      return grouped((a) => a.officer.name, "Officer");
    case "source":
      return grouped((a) => a.source, "Source");
    case "index": {
      const r = [...ds].sort((a, b) => a.rank - b.rank);
      return {
        charts: [{ kind: "bars", title: "Department Performance Index (out of 100)", series: [{ label: "Index", color: blue }], rows: r.slice(0, 12).map((d) => ({ label: d.short, values: [d.index] })) }],
        head: ["Rank", "Department", "Index", "Compliance", "Average days to close", "Rank change"],
        rows: r.map((d) => [d.rank, d.name, d.index, `${Math.round((d.completed / d.total) * 100)}%`, d.avgDays, d.trend > 0 ? `up ${d.trend}` : d.trend < 0 ? `down ${-d.trend}` : "same"]),
      };
    }
    case "effectiveness":
      return {
        kpis: [
          ["Decisions per meeting", "11.4"],
          ["Closed before next meeting", "64%"],
          ["Average duration", "2 h 06 m"],
          ["Average time per item", "7 min"],
          ["Attendance", "91%"],
        ],
        charts: [
          { kind: "line", title: "Action points closed before the next meeting (%)", labels: trend.labels.slice(-n), series: [{ label: "Closed %", color: green, data: [48, 51, 50, 54, 55, 53, 58, 57, 60, 61, 59, 64].slice(-n) }] },
          { kind: "line", title: "Minutes per agenda item", labels: trend.labels.slice(-n), series: [{ label: "Planned", color: "var(--text-3)", data: Array(n).fill(6) }, { label: "Actual", color: blue, data: [8, 7, 8, 9, 7, 7, 8, 7, 7, 6, 7, 7].slice(-n) }] },
        ],
        head: ["Meeting", "Date", "Decisions", "Action points", "Status"],
        rows: meetings.filter((m) => m.actionPoints && inRange(m.date)).map((m) => [`#${m.no}`, m.date, Math.round(m.actionPoints / 4), m.actionPoints, m.status]),
      };
    case "escalation": {
      const levels = office.ladder.map((l, i) => `Level ${i + 1} · ${l}`);
      return {
        charts: [{ kind: "bars", title: "Escalated action points by level", series: [{ label: "Items", color: purple }], rows: levels.map((l, i) => ({ label: l, values: [aps.filter((a) => a.escalation === i + 1).length] })) }],
        head: ["ID", "Action", "Department", "Level", "Days overdue"],
        rows: aps.filter((a) => a.escalation > 0).sort((a, b) => b.escalation - a.escalation).map((a) => [a.id, a.title, departments.find((d) => d.id === a.dept)!.short, `L${a.escalation}`, Math.max(0, -a.daysLeft)]),
      };
    }
    case "extension": {
      const rows: [string, string, number, number, number][] = ((w.content.extensionOutcomes ?? w.extensions.map((x) => [x.dept, x.previous + 1, x.previous, 0])) as [string, number, number, number][]).filter((x) => ids.has(x[0])).map((x) => [x[0], departments.find((d) => d.id === x[0])!.short, x[1], x[2], x[3]]);
      return {
        charts: rows.length ? [{ kind: "bars", title: "Extension requests and outcome", series: [{ label: "Approved", color: green }, { label: "Rejected", color: red }, { label: "Pending", color: blue }], rows: rows.map((x) => ({ label: x[1], values: [x[3], x[4], x[2] - x[3] - x[4]] })) }] : [],
        head: ["Department", "Requested", "Approved", "Rejected", "Pending"],
        rows: rows.map((x) => [x[1], x[2], x[3], x[4], x[2] - x[3] - x[4]]),
      };
    }
    case "reminder": {
      const rows: [string, number, number, number, number][] = !w.demo ? counted(w) : [["WhatsApp", 412, 398, 331, 14], ["SMS", 420, 409, 0, 11], ["Email", 380, 371, 204, 9], ["Portal", 420, 420, 352, 0], ["IVR", 36, 29, 29, 7]];
      return {
        charts: [{ kind: "bars", title: "Reminder delivery by channel", series: [{ label: "Delivered", color: green }, { label: "Failed", color: red }], rows: rows.map((x) => ({ label: x[0], values: [x[2], x[4]] })) }],
        head: ["Channel", "Sent", "Delivered", "Read", "Failed"],
        rows: rows.map((x) => (x[0] === "SMS" ? [x[0], x[1], x[2], "not reported", x[4]] : x)),
      };
    }
    case "closure":
      return {
        charts: [{ kind: "bars", title: "Average days to close by department", series: [{ label: "Days", color: blue }], rows: [...ds].sort((a, b) => b.avgDays - a.avgDays).slice(0, 12).map((d) => ({ label: d.short, values: [d.avgDays] })) }],
        head: ["Department", "Completed", "Average days to close", "Waiting for verification"],
        rows: [...ds].sort((a, b) => b.avgDays - a.avgDays).map((d) => [d.name, d.completed, d.avgDays, Math.max(0, Math.round(d.pending / 12))]),
      };
    case "recurring": {
      const rows: Row[] = (w.content.recurringIssues ?? actionPoints.filter((a) => a.escalation >= 3).map((a) => [a.title, departments.find((d) => d.id === a.dept)!.short, 3, w.insights[0]?.sources.join(", ") ?? "—", a.status])).filter((x) => ds.some((d) => d.short === x[1]));
      return {
        charts: rows.length ? [{ kind: "bars", title: "Meetings in which the matter was discussed", series: [{ label: "Meetings", color: purple }], rows: rows.map((x) => ({ label: String(x[0]), values: [Number(x[2])] })) }] : [],
        head: ["Issue", "Department", "Meetings", "Discussed in", "Position"],
        rows,
      };
    }
    default:
      return {
        charts: [
          { kind: "bars", title: "Completed, pending and overdue by department", series: cpo, rows: byPending.slice(0, 10).map((d) => ({ label: d.short, values: [d.completed, d.pending - d.overdue, d.overdue] })) },
          { kind: "line", title: "Pending and overdue, all departments, recent meetings", labels: trend.labels.slice(-n), series: [{ label: "Pending", color: blue, data: trend.pending.slice(-n) }, { label: "Overdue", color: red, data: trend.overdue.slice(-n) }] },
        ],
        head: ["Department", "Total", "Completed", "Pending", "Overdue", "Average days"],
        rows: byPending.map((d) => [d.name, d.total, d.completed, d.pending, d.overdue, d.avgDays]),
      };
  }
}
