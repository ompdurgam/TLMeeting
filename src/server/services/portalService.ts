import "server-only";
import { demoMode, demoResetAllowed, env, environment } from "@/config/env";
import { timeUntil } from "@/lib/countdown";
import { clockTime, dayNumber } from "@/lib/dates";
import { roleInfo } from "@/config/roles";
import type { Context } from "@/server/http/context";
import { actionPointRepository } from "@/server/repositories/actionPointRepository";
import { auditRepository } from "@/server/repositories/auditRepository";
import { departmentRepository } from "@/server/repositories/departmentRepository";
import { extensionRepository } from "@/server/repositories/extensionRepository";
import { meetingRepository } from "@/server/repositories/meetingRepository";
import { messageRepository } from "@/server/repositories/messageRepository";
import { recordRepository } from "@/server/repositories/recordRepository";
import { settingsRepository } from "@/server/repositories/settingsRepository";
import type { Office, OfficeContent, PortalData } from "@/types/portal";
import { workplaces } from "./authService";
import { activeAi } from "./aiService";
import { attachmentRepository } from "@/server/repositories/attachmentRepository";
import { sampleDate, today as portalToday } from "./clock";
import { escalationRules, runDaily } from "./dailyService";
import { departmentFigures, officeFigures } from "./figuresService";
import { cutoffFor } from "./meetingService";
import { settleNext } from "./sessionService";

const EMPTY_CONTENT: Pick<OfficeContent, "summary" | "chapters" | "captured" | "prompts" | "assignees"> = { summary: [], chapters: [], captured: [], prompts: ["What is overdue?", "Which departments improved most?"], assignees: [] };
const weekdayOf = (dmy: string) => new Date(dayNumber(dmy) * 86_400_000).toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" });

/** Everything one person sees of their office. Department officers get only their own department's records. */
export async function loadPortal({ role, office: setup, who, designation, dept, parichay }: Context): Promise<PortalData> {
  const [{ headTitle, isState, officers, agendaTotal, nextNo, lastNo, ...office }, , today, ai] = await Promise.all([
    settleNext(setup),
    runDaily(setup),
    portalToday(),
    activeAi(),
  ]);
  const id = office.id;
  // Cross-department records are not even read for a department officer
  const all = <T>(read: () => Promise<T[]>): Promise<T[]> => (dept ? Promise.resolve([]) : read());

  const [departments, updates, actionPoints, departmentItems, drafts, meetings, agendas, invitees, live, extensions, notes, reminders, spokenLines, transcript, snippets, decisions, paras, rows, changes, comments, detected, insights, content, views, audit, attachments, rules] = await Promise.all([
    departmentRepository.list(id),
    departmentRepository.updates(id),
    actionPointRepository.list(id, today.date, dept),
    actionPointRepository.items(id, today.date, dept),
    actionPointRepository.drafts(id, dept),
    meetingRepository.list(id),
    meetingRepository.agendas(id),
    meetingRepository.invitees(id),
    meetingRepository.live(id),
    extensionRepository.list(id, dept),
    messageRepository.notifications(id, today.date, dept),
    all(() => messageRepository.reminders(id)),
    recordRepository.spoken(id),
    all(() => recordRepository.live(id)),
    all(() => recordRepository.snippets(id)),
    recordRepository.decisions(id),
    recordRepository.paragraphs(id),
    all(() => recordRepository.rows(id)),
    all(() => recordRepository.changes(id)),
    all(() => recordRepository.comments(id)),
    all(() => recordRepository.detections(id)),
    all(() => recordRepository.insights(id)),
    recordRepository.content(id),
    settingsRepository.views(id, role),
    dept ? auditRepository.forDepartment(id, dept) : auditRepository.list(id, { samples: false }),
    attachmentRepository.list(id, dept),
    escalationRules(id),
  ]);

  const deptAgendaNos = dept
    ? new Set([
        ...Object.values(agendas).flat().filter((a) => a.dept === dept).map((a) => a.no),
        ...departmentItems.map((i) => i.agendaNo),
      ])
    : null;
  const lines = deptAgendaNos
    ? spokenLines.filter((l) => l.agendaNo !== undefined && deptAgendaNos.has(l.agendaNo))
    : spokenLines;

  const next = meetings.find((m) => m.no === nextNo);
  const last = meetings.find((m) => m.no === lastNo) ?? {
    id: "m0",
    no: 0,
    title: "",
    date: today.date,
    time: "11:00 AM",
    chair: office.designation,
    venue: office.venues[0] ?? "",
    vc: "",
    vcLink: "",
    departments: 0,
    status: "Proceedings Issued" as const,
    actionPoints: 0,
    proceedings: "issued" as const,
    startedAt: null,
    startedBy: null,
    day: today.weekday,
    countdown: "",
    cutoff: "",
    updatesReceived: 0,
    updatesTotal: 0,
    published: false,
  };
  const published = meetings
    .filter((m) => m.published && (!dept || invitees[m.no]?.includes(dept)))
    .map((m) => ({ ...m, departmentIds: dept ? [dept] : (invitees[m.no] ?? []), agenda: (agendas[m.no] ?? []).filter((a) => !dept || a.dept === dept) }));
  // The demonstration shows prepared figures; otherwise they are worked out from the records
  const figures = demoMode() && content.kpis ? null : officeFigures(actionPoints);
  const deptOf = new Map(actionPoints.map((a) => [a.id, a.dept]));
  // Departments with items on the next agenda are counted as they stand now
  const counted = updates
    .filter((u) => !dept || u.dept === dept)
    .map((u) => {
      const mine = departmentItems.filter((i) => deptOf.get(i.id) === u.dept);
      const done = mine.filter((i) => i.updated).length;
      return mine.length ? { ...u, done, total: mine.length, state: done === 0 ? ("Not submitted" as const) : done < mine.length ? ("Partial" as const) : ("Submitted" as const) } : u;
    });
  const now = { date: today.date, time: sampleDate() ? "09:00 AM" : clockTime() };
  const cutoff = next ? (next.cutoff || cutoffFor(next.date)) : "";
  const [cutDate, cutTime] = cutoff ? cutoff.split(", ") : ["", ""];

  return {
    demo: demoMode(),
    uat: environment() === "uat",
    canReset: demoResetAllowed(role),
    workplaces: parichay ? await workplaces(parichay) : [],
    ai: ai && { label: ai.label, voice: ai.audio },
    role,
    person: { name: who, designation, label: roleInfo[role].label },
    dept,
    office: office as Office,
    isState,
    today,
    headTitle,
    departments: figures ? departmentFigures(departments, actionPoints) : departments,
    actionPoints,
    meetings: meetings.filter((m) => !m.published && m.no > 0),
    published,
    next: next
      ? {
          id: next.id,
          no: next.no,
          date: next.date,
          day: weekdayOf(next.date),
          time: next.time,
          venue: next.venue,
          vc: next.vc ?? "",
          vcLink: next.vcLink,
          countdown: ((t) => (t ? `in ${t}` : next.date === today.date ? "today" : "not held yet"))(timeUntil(now, { date: next.date, time: next.time })),
          updatesReceived: counted.filter((u) => u.state === "Submitted").length,
          updatesTotal: counted.length,
          cutoff,
        }
      : {
          id: "",
          no: 0,
          date: today.date,
          day: today.weekday,
          time: "11:00 AM",
          venue: office.venues[0] ?? "",
          vc: "",
          vcLink: "",
          countdown: "No meeting scheduled",
          updatesReceived: 0,
          updatesTotal: 0,
          cutoff: "",
        },
    running: ((m) => (m?.startedAt ? { no: m.no, startedAt: m.startedAt, startedBy: m.startedBy ?? "" } : null))(meetings.find((m) => m.status === "Live")),
    cutoffIn: cutDate && cutTime ? timeUntil(now, { date: cutDate, time: cutTime }) : "",
    attachments,
    uploadMaxMb: env().UPLOAD_MAX_MB,
    escalationRules: rules,
    last,
    officers,
    agenda: agendas[nextNo] ?? [],
    agendas: dept
      ? Object.fromEntries(Object.entries(agendas).map(([k, list]) => [k, list.filter((a) => a.dept === dept)]))
      : agendas,
    agendaTotal: demoMode() && isState ? agendaTotal : (agendas[nextNo]?.length ?? 0),
    departmentItems,
    drafts,
    insights,
    updates: counted,
    reminders,
    lines,
    decisions: !dept || last.proceedings === "issued" ? decisions : decisions.filter((d) => d.dept === dept),
    paras: !dept || last.proceedings === "issued" ? paras : [],
    rows,
    changes,
    comments,
    transcript,
    detected,
    extensions,
    snippets,
    notes,
    views,
    proceedings: last.proceedings ?? "review",
    live,
    audit,
    content: { ...EMPTY_CONTENT, ...content, ...figures, ...(demoMode() ? {} : { proceedingsDocument: undefined, perDepartment: undefined }), ...(dept ? { brief: undefined, itemContext: undefined, recurringIssues: undefined, extensionOutcomes: undefined, askHistory: undefined, actionRecord: undefined, proceedingsDocument: undefined, carriedForward: undefined, aiSuggestions: undefined, otherReviews: undefined, attendanceNote: undefined, summary: last.proceedings === "issued" ? (content.summary ?? []) : [], whatsappThread: content.whatsappThread?.dept === dept ? content.whatsappThread : undefined, mobileMessage: content.whatsappThread?.dept === dept ? content.mobileMessage : undefined } : {}) },
  };
}
