import { dayNumber, daysBetween } from "@/lib/dates";
import type { Department, Meeting } from "@/types/domain";
import type { AskAnswer, AskSource } from "@/types/portal";

export type Scope = { meetings: string; dept: string; dates: string };
const windows: Record<string, (today: string) => number> = { "Last 30 days": () => 30, "Last 3 months": () => 92, "This year": (d) => dayNumber(d) - dayNumber(`01-01-${d.slice(6)}`) };

/** Keeps only records inside the chosen scope. The written answer is shown only if every citation behind it is in scope. */
export function applyScope(a: AskAnswer, sc: Scope, meetings: Meeting[], name: string, today: string, deptById: (id: string) => Department): AskAnswer {
  if (a.kind !== "answer") return a;
  const inScope = (x: AskSource) => {
    const m = meetings.find((k) => `#${k.no}` === x.meeting.replace("TL Meeting ", ""));
    const review = !m || m.title.startsWith(name);
    return (sc.meetings === "All meetings" || (sc.meetings === "TL reviews only") === review) && (sc.dates === "Any date" || daysBetween(x.date, today) <= windows[sc.dates](today));
  };
  const sources = a.sources.filter(inScope);
  const related = a.related.filter((x) => sc.dept === "All departments" || deptById(x.dept).short === sc.dept);
  if (sources.length === 0 || (sc.dept !== "All departments" && related.length === 0)) return { kind: "none" };
  const narrowed = sources.length < a.sources.length || related.length < a.related.length;
  return { ...a, sources, related, text: narrowed ? sources.map((x) => `${x.date}, ${x.meeting}: “${x.quote}”`) : a.text };
}
