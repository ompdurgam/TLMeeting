import type { ActionPoint, ActionStatus, Confidence, Department, Meeting, Priority, Role, Stage } from "./domain";

/** What the browser receives for the office in use. Assembled by server/services/portalService. */
export type Level = "State" | "Department group" | "Department" | "District" | "Zila Panchayat";
export const LEVELS: Level[] = ["State", "Department group", "Department", "District", "Zila Panchayat"];

export type Office = {
  id: string;
  level: Level;
  designation: string;
  officer: string;
  jurisdiction: string;
  org: string;
  scope: string;
  meetingName: string;
  code: string;
  section: { officer: string; designation: string };
  venues: string[];
  /** Escalation ladder, lowest level first; the last one is always the Chair */
  ladder: string[];
  reportsTo: string;
  parichay: string;
};

/** What the office switcher needs to know about each office */
export type OfficeChoice = Pick<Office, "id" | "designation" | "jurisdiction">;

export type AgendaItem = { no: number; title: string; dept: string; minutes: number; used?: number; status: "Done" | "Current" | "Upcoming" | "Skipped"; source: "Auto" | "AI" | "Manual"; fileNo?: string };
export type Speaker = { name: string; designation: string };
export type TranscriptLine = { t: string; speaker: Speaker | null; lang: "EN" | "HI"; text: string; marks?: { text: string; kind: "decision" | "action" | "deadline" }[]; confidential?: string; agendaNo?: number; agendaTitle?: string };
export type SpokenLine = { t: string; who: string; des: string; text: string; agendaNo?: number; agendaTitle?: string };
export type Decision = { text: string; dept: string; ts: string };
export type DraftParagraph = { id: string; section: string; text: string; /** Reviewed Hindi; taken from the glossary when empty */ alt: string; confidence: Confidence; state: "pending" | "accepted" | "rejected"; editing?: boolean };
export type DraftRow = { id: string; action: string; dept: string; officer: string; deadline: string; priority: Priority; confidence: Confidence; ts: string; verified: boolean };
/** A designation from master_designations, offered while typing */
export type Designation = { name: string; nameHi: string; cadre: string };
/** A day off on the Government of Chhattisgarh calendar. date is DD-MM-YYYY. */
export type Holiday = { date: string; name: string; nameHi: string; category: "Govt" | "Local" | "Optional"; letterUrl: string | null };
/** An AI-suggested action for the draft, with what was said that calls for it */
export type PlanSuggestion = Omit<DraftRow, "id" | "verified"> & { reason: string };
export type Detection = { id: string; kind: "Decision" | "Action Point" | "Instruction"; text: string; dept?: string; officer?: string; deadline?: string; parsed?: string; confidence: Confidence; state: "pending" | "accepted" | "rejected"; atLine: number; agendaNo?: number; agendaTitle?: string };
export type ExtensionRequest = { id: string; ap: string; title: string; dept: string; current: string; requested: string; days: number; reason: string; previous: number; state: "Pending" | "Approved" | "Rejected" };
export type Snippet = { meeting: string; ts: string; speaker: string; text: string };
export type ReviewChange = { kind: string; text: string; who: string };
export type ReviewComment = { who: string; role: string; time: string; text: string };
export type Delivery = "Sent" | "Delivered" | "Read" | "Failed";
export type Channel = "WhatsApp" | "SMS" | "Portal" | "Email" | "IVR";
export type Notification = { id: number; channel: Channel; title: string; body: string; dept: string; meeting: string; time: string; day: "Today" | "Yesterday" | "Earlier"; status: Delivery; unread: boolean; escalation: boolean };
export type Reminder = { id: number; officer: string; dept: string; channel: Exclude<Channel, "Portal">; template: string; sent: string; status: Delivery };
export type DepartmentUpdate = { dept: string; state: "Submitted" | "Partial" | "Not submitted"; done: number; total: number };
/** One department's item on the next agenda */
export type DepartmentItem = { id: string; agendaNo: number; title: string; instruction: string; source: string; clip: string; deadline: string; daysLeft: number; status: ActionStatus; updated: boolean; fileNo: string; remark?: string };
export type Insight = { kind: string; text: string; confidence: Confidence; cta: string; sources: string[] };
export type AuditEntry = { at: string; who: string; what: string; target: string; before?: string; after?: string; note?: string; ip?: string };
export type Attachment = { id: number; actionPoint: string; name: string; mime: string; size: number; by: string; at: string };
export type EscalationRule = { name: string; when: number; channels: string[] };
export type SavedView = { view: string; q: string; dept: string; status: string; priority: string; source: string; range: string; meeting: string; officer: string };
export type Proceedings = "review" | "approval" | "signed" | "issued";
export type LiveSession = { item: number; captured: number; confidential: boolean };

export type PortalActionPoint = ActionPoint & { stage: Stage; /** On the Chair's own list, and offered for the next agenda */ chairLevel: boolean };
/** Meetings published from the wizard carry their own agenda and invitees */
export type PublishedMeeting = Meeting & { departmentIds: string[]; agenda: { no: number; title: string; dept: string; minutes: number }[]; cutoff: string };
export type NextMeeting = { id: string; no: number; date: string; day: string; time: string; venue: string; vc: string; vcLink: string; countdown: string; updatesReceived: number; updatesTotal: number; cutoff: string };

/** Figures and narrative blocks used by one screen. Keys match office_content.content_key. */
export type OfficeContent = {
  kpis: { total: string; pending: string; overdue: string; dueWeek: string; compliance: string; escalated: string };
  kpiSparks: { total: number[]; week: number[]; compliance: number[]; escalated: number[] };
  deltas: { total: string; pending: string; overdue: string; week: string; compliance: string; escalated: string };
  trend: { labels: string[]; pending: number[]; overdue: number[] };
  summary: string[];
  chapters: { at: string; label: string }[];
  captured: { t: string; d: string }[];
  prompts: string[];
  askHistory?: string[];
  brief?: { issues: { title: string; dept: string; why: string }[]; attention: { dept: string; reason: string }[]; missing: string[]; previous: { text: string; status: ActionStatus }[]; recurring: string[] };
  captions?: [string, string][];
  perDepartment?: { id: string; n: number }[];
  actionRecord?: {
    events: { kind: string; title: string; actor: string; time: string; body?: string; delivery?: Delivery }[];
    comments: { who: string; role: string; time: string; text: string; voice?: string }[];
    reminders: [string, string, Delivery][];
    proofs: string[];
    locationCheck: string;
    dependency: { actionPoint: string; from: string; on: string; note: string };
  };
  proceedingsDocument?: { attendance: string; summary: string; items: { heading: string; parts: [string, boolean][] }[]; actions: [string, string, string][]; more: string };
  attendanceNote?: { text: string };
  carriedForward?: string[];
  whatsappThread?: { officer: string; dept: string; actionPoint: string; sent: string; reply: string; replied: string };
  aiSuggestions?: { id: string; kind: string; title: string; confidence: Confidence; pct: number; text: string; item: { title: string; dept: string; minutes: number } }[];
  otherReviews?: { title: string; note: string }[];
  publishWarnings?: string[];
  mobileMessage?: { actionPoint: string };
  /** Officers an action point can be reassigned to */
  assignees: string[];
  extensionOutcomes?: [string, number, number, number][];
  recurringIssues?: [string, string, number, string, string][];
  itemContext?: { actionPoint: string; instructions: [string, string][]; update: { date: string; text: string; short: string; progress: number }; proofs: string[] };
};

/** One role in one office that a person may act in */
export type Workplace = { id: number; role: Role; title: string; place: string; level: string; home: string };

export type PortalData = {
  /** No sign-in: shown with sample data only */
  demo: boolean;
  /** The acceptance-testing installation: marked on every screen */
  uat: boolean;
  /** Whether the sample records can be put back */
  canReset: boolean;
  /** Other roles and offices this person may switch to */
  workplaces: Workplace[];
  /** The AI service in use, or null when AI screens show samples */
  ai: { label: string; voice: boolean } | null;
  role: Role;
  person: { name: string; designation: string; label: string };
  /** Set for department officers */
  dept?: string;
  office: Office;
  /** The State-level office has hand-written sample content on several screens */
  isState: boolean;
  today: { date: string; weekday: string };
  headTitle: string;
  departments: Department[];
  actionPoints: PortalActionPoint[];
  meetings: Meeting[];
  published: PublishedMeeting[];
  next: NextMeeting;
  last: Meeting;
  officers: number;
  agenda: AgendaItem[];
  agendas: Record<number, AgendaItem[]>;
  agendaTotal: number;
  departmentItems: DepartmentItem[];
  drafts: Record<string, { status: ActionStatus; remark: string }>;
  insights: Insight[];
  updates: DepartmentUpdate[];
  reminders: Reminder[];
  lines: SpokenLine[];
  decisions: Decision[];
  paras: DraftParagraph[];
  rows: DraftRow[];
  changes: ReviewChange[];
  comments: ReviewComment[];
  transcript: TranscriptLine[];
  detected: Detection[];
  extensions: ExtensionRequest[];
  snippets: Snippet[];
  notes: Notification[];
  attachments: Attachment[];
  uploadMaxMb: number;
  escalationRules: EscalationRule[] | null;
  /** The meeting going on now */
  running: { no: number; startedAt: string; startedBy: string } | null;
  /** Time left to send updates, or null when it has passed */
  cutoffIn: string | null;
  views: Record<string, SavedView>;
  proceedings: Proceedings;
  live: LiveSession;
  audit: AuditEntry[];
  content: OfficeContent;
};

export type AskSource = { meeting: string; date: string; ts: string; speaker: string; quote: string };
export type AskAnswer =
  | { kind: "answer"; text: string[]; sources: AskSource[]; related: { id: string; title: string; dept: string; status: ActionStatus }[] }
  | { kind: "none" }
  | { kind: "unavailable" }
  | { kind: "restricted"; dept: string };

export type PortalUser = { name: string; designation: string; role: string; dept: string | null; scope?: string; parichay: string; last: string; active: boolean };
export type OfficeRow = { key: string; designation: string; officer: string; level: string; jurisdiction: string; reportsTo: string; departments: number | null };
export type MessageTemplate = { id: string; name: string; channel: string; status: string; body: string };
export type TimeLimit = { source: string; days: number; reminders: string; escalateAfter: string };
export type Integration = { name: string; desc: string; connected: boolean; note: string };
export type AiSettings = { enabled?: boolean; vocabulary: string[] };
export type AdminData = {
  aiService: { label: string; model: string; configured: boolean };
  users: PortalUser[];
  offices: OfficeRow[];
  /** For giving an account its office and department */
  places: { id: string; designation: string; departments: { id: string; name: string }[] }[];
  departments: (Department & { nameHi: string })[];
  /** master_department_names: offered when a department is added or renamed */
  departmentNames: string[];
  templates: MessageTemplate[];
  limits: TimeLimit[];
  integrations: Integration[];
  audit: AuditEntry[];
  ai: AiSettings;
  templateSample: Record<string, string>;
  health: { upSince: string; sessions: number; queued: number; storedBytes: number };
};
