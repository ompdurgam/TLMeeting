"use client";

import { useChange, usePortal } from "@/providers/PortalProvider";
import { api } from "@/lib/apiClient";
import { addDays, to12Hour, to24Hour, toIso } from "@/lib/dates";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Department } from "@/types/domain";
import type { PortalActionPoint } from "@/types/portal";

export const DURATIONS: Record<string, number> = { "1 hour": 60, "1 hour 30 minutes": 90, "2 hours": 120, "3 hours": 180 };
export const STEPS = ["Details", "Participants", "Agenda", "Reminders & updates", "Review & publish"];

export type Item = { id: string; title: string; dept: string; minutes: number; source: "Auto" | "AI" | "Manual"; include: boolean };

const itemsFrom = (list: PortalActionPoint[]): Item[] =>
  list
    .filter((a) => a.status !== "Completed" && a.status !== "No Further Action Required" && a.stage !== "Closed")
    .map((a) => ({ id: a.id, title: a.title, dept: a.dept, minutes: a.daysLeft < -30 ? 10 : 6, source: "Auto" as const, include: true }));

const contactsFor = (list: Department[], isState: boolean, headTitle: string): Record<string, { officer: string; designation: string; mobile: string; wa: string; email: string }> =>
  Object.fromEntries(
    list.map((d, i) => [
      d.id,
      {
        officer: d.hod,
        designation: !isState ? headTitle : i % 3 === 0 ? "Principal Secretary" : "Secretary",
        mobile: `+91 •••••• ${String(4100 + i * 37).slice(-4)}`,
        wa: ["pwd", "energy", "home"].includes(d.id) || (!isState && i === list.length - 1) ? "" : `+91 •••••• ${String(4100 + i * 37).slice(-4)}`,
        email: isState ? `secy.${d.id}@[state].gov.in` : `${d.id}@[state].gov.in`,
      },
    ]),
  );


const monthOf = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

/** Everything the wizard knows and can do. The step screens only show it. */
export function useMeetingWizard() {
  const w = usePortal();
  const { office, departments, meetings, published: added, next, isState, today, deptById, content } = w;
  const suggestions = content.aiSuggestions ?? [];
  const warnings = content.publishWarnings ?? [];
  // Whose message the previews show
  const recipient = departments.find((d) => d.id === content.whatsappThread?.dept) ?? departments[0];
  const run = useChange();
  const officers = useMemo(() => contactsFor(departments, isState, w.headTitle), [departments, isState, w.headTitle]);
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [published, setPublished] = useState<number | null>(null);

  // "Edit agenda" opens the wizard at a step for the already published meeting #42
  const [editing, setEditing] = useState(false);
  const no = published ?? (editing ? next.no : Math.max(0, ...meetings.map((m) => m.no), ...added.map((m) => m.no)) + 1);
  // Step 1
  const [title, setTitle] = useState(`${office.meetingName} – ${monthOf(toIso(addDays(today.date, 18)))}`);
  const [chair, setChair] = useState(office.designation);
  const [date, setDate] = useState(toIso(addDays(today.date, 18)));
  const [time, setTime] = useState(to24Hour(next.time));
  const [duration, setDuration] = useState("2 hours");
  const [venue, setVenue] = useState(office.venues[0]);
  const [hybrid, setHybrid] = useState(true);
  const [vcLink, setVcLink] = useState("");
  const [confidential, setConfidential] = useState<"normal" | "restricted">("normal");
  // Step 2
  const [selected, setSelected] = useState<string[]>(departments.map((d) => d.id));
  const [attendance, setAttendance] = useState<"mandatory" | "optional">("mandatory");
  // Step 3
  const carryForwardSource = useMemo(
    () => (w.demo ? w.actionPoints.filter((a) => a.chairLevel) : w.actionPoints),
    [w.demo, w.actionPoints],
  );
  const [items, setItems] = useState<Item[]>(() => itemsFrom(carryForwardSource));
  useEffect(() => {
    setItems((prev) => {
      if (prev.length > 0) return prev;
      return itemsFrom(carryForwardSource);
    });
  }, [carryForwardSource]);
  const [groupByDept, setGroupByDept] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [manual, setManual] = useState({ title: "", dept: departments[0]?.id ?? "", minutes: "6" });
  // Step 4
  const [channels, setChannels] = useState({ WhatsApp: true, SMS: true, Portal: true, Email: false, IVR: false });
  const [msgLang, setMsgLang] = useState<"en" | "state" | "both">("en");

  useEffect(() => {
    const st = Number(new URLSearchParams(window.location.search).get("step"));
    if (st >= 1 && st <= 5) {
      setStep(st - 1);
      setEditing(true);
      setTitle(`${office.meetingName} – ${monthOf(toIso(next.date))}`);
      setDate(next.date.split("-").reverse().join("-"));
      if (w.agenda.length > 0) {
        const existing: Item[] = w.agenda.map((a) => ({
          id: `existing-${a.no}`,
          title: a.title,
          dept: a.dept,
          minutes: a.minutes,
          source: a.source,
          include: true,
        }));
        const existingTitles = new Set(existing.map((e) => `${e.dept}:${e.title.trim().toLowerCase()}`));
        const extra = itemsFrom(carryForwardSource).filter(
          (x) => !existingTitles.has(`${x.dept}:${x.title.trim().toLowerCase()}`),
        );
        setItems([...existing, ...extra]);
        setSelected((prev) => [...new Set([...prev, ...existing.map((e) => e.dept)])]);
      }
    }
  }, [office.meetingName, next.date, w.agenda, carryForwardSource]);

  const included = items.filter((i) => i.include);
  const totalMin = included.reduce((a, b) => a + b.minutes, 0);
  const DURATION = DURATIONS[duration];
  const dmy = date.split("-").reverse().join("-");
  const back = (days: number) => addDays(dmy || today.date, -days);
  const at = time ? to12Hour(time) : "";
  const weekday = date ? new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" }) : "";
  const cutoff = `${back(2)}, 05:00 PM`;
  const problems = [
    !title.trim() && "Enter a meeting title.",
    (!date || date < toIso(today.date)) && `Choose a date from ${today.date} onwards.`,
    !time && "Choose a start time.",
    selected.length === 0 && "Select at least one department.",
    included.length === 0 && "Include at least one agenda item.",
  ].filter(Boolean) as string[];

  const publish = async () => {
    if (problems.length) return;
    const agendaPayload = included.map((x) => ({ title: x.title, dept: x.dept, minutes: x.minutes, source: x.source }));
    const body = { title: title.trim(), date, time, chair, venue, hybrid, vcLink: vcLink.startsWith("https://") ? vcLink : "", departmentIds: selected, agenda: agendaPayload };
    const done = await run(() =>
      editing
        ? api<{ no: number }>("POST", "/meetings/next/agenda", { departmentIds: selected, agenda: agendaPayload })
        : api<{ no: number }>("POST", "/meetings", body),
    );
    if (done) setPublished(done.data.no);
  };
  const noWhatsApp = !w.demo ? [] : selected.filter((d) => !officers[d].wa);

  const move = (id: string, dir: -1 | 1) =>
    setItems((list) => {
      const i = list.findIndex((x) => x.id === id);
      const j = i + dir;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const dropOn = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    setItems((list) => {
      const from = list.findIndex((x) => x.id === dragId);
      const to = list.findIndex((x) => x.id === targetId);
      const next = [...list];
      const [m] = next.splice(from, 1);
      next.splice(to, 0, m);
      return next;
    });
    setDragId(null);
  };

  const ordered = useMemo(
    () => (groupByDept ? [...items].sort((a, b) => a.dept.localeCompare(b.dept)) : items),
    [items, groupByDept],
  );

  const perDept = included.reduce<Record<string, number>>((acc, i) => ({ ...acc, [i.dept]: (acc[i.dept] ?? 0) + 1 }), {});

  /** Automatically adds a department (and its representative officer) to participants when an agenda item for it is added/included. */
  const ensureParticipant = (deptId: string): boolean => {
    if (!deptId || selected.includes(deptId)) return false;
    setSelected((prev) => (prev.includes(deptId) ? prev : [...prev, deptId]));
    return true;
  };

  return { demo: w.demo, suggestions, warnings, recipient, office, departments, meetings, added, next, isState, today, deptById, officers, router, step, setStep, published, setPublished, editing, setEditing, no, title, setTitle, chair, setChair, date, setDate, time, setTime, duration, setDuration, venue, setVenue, hybrid, setHybrid, vcLink, setVcLink, confidential, setConfidential, selected, setSelected, ensureParticipant, attendance, setAttendance, items, setItems, groupByDept, setGroupByDept, dragId, setDragId, manual, setManual, channels, setChannels, msgLang, setMsgLang, included, totalMin, DURATION, dmy, back, at, weekday, cutoff, problems, publish, noWhatsApp, move, dropOn, ordered, perDept };
}
export type Wizard = ReturnType<typeof useMeetingWizard>;
