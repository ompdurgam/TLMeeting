import "server-only";
import type { Department } from "@/types/domain";
import type { OfficeContent, PortalActionPoint } from "@/types/portal";

const closed = (a: PortalActionPoint) => a.stage === "Closed";
const overdue = (a: PortalActionPoint) => !closed(a) && a.daysLeft < 0;

/** Department figures worked out from its action points. */
export function departmentFigures(departments: Department[], points: PortalActionPoint[]): Department[] {
  const scored = departments.map((d) => {
    const mine = points.filter((a) => a.dept === d.id);
    const completed = mine.filter(closed).length;
    const late = mine.filter(overdue);
    const age = (a: PortalActionPoint) => Math.max(0, -a.daysLeft);
    const ageing: Department["ageing"] = [0, 0, 0, 0];
    for (const a of mine.filter((x) => !closed(x))) ageing[age(a) <= 15 ? 0 : age(a) <= 30 ? 1 : age(a) <= 60 ? 2 : 3]++;
    // Closure, less a penalty for what is late
    const index = mine.length ? Math.max(0, Math.round((100 * completed) / mine.length + 50 * (1 - completed / mine.length) * (1 - late.length / Math.max(1, mine.length - completed)))) : 100;
    const avgDays = late.length ? Math.round(late.reduce((n, a) => n + age(a), 0) / late.length) : 0;
    return { ...d, total: mine.length, completed, pending: mine.length - completed, overdue: late.length, avgDays, ageing, index, trend: 0 };
  });
  const order = [...scored].sort((a, b) => b.index - a.index || a.overdue - b.overdue);
  return scored.map((d) => ({ ...d, rank: order.indexOf(d) + 1 }));
}

/** Dashboard figures for an office without stored ones. */
export function officeFigures(points: PortalActionPoint[]): Pick<OfficeContent, "kpis" | "kpiSparks" | "deltas" | "trend"> {
  const total = points.length;
  const done = points.filter(closed).length;
  const late = points.filter(overdue).length;
  const week = points.filter((a) => !closed(a) && a.daysLeft >= 0 && a.daysLeft <= 7).length;
  const raised = points.filter((a) => a.escalation > 0 && !closed(a)).length;
  const percent = total ? Math.round((100 * done) / total) : 0;
  return {
    kpis: { total: total.toLocaleString("en-IN"), pending: String(total - done), overdue: String(late), dueWeek: String(week), compliance: total ? `${percent}%` : "—", escalated: String(raised) },
    // No history is kept yet, so no trend is drawn
    kpiSparks: { total: [], week: [], compliance: [], escalated: [] },
    deltas: { total: "", pending: "", overdue: "", week: "", compliance: "", escalated: "" },
    trend: { labels: [], pending: [], overdue: [] },
  };
}
