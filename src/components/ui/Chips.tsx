import {
  AlertTriangle,
  ArrowUpCircle,
  BadgeCheck,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Circle,
  CircleDashed,
  CircleSlash,
  Clock,
  FileCheck2,
  Flag,
  Loader,
  Radio,
  Send,
  Sparkles,
  XCircle,
  type AppIcon,
} from "@/components/icons";
import type { ActionStatus, MeetingStatus, Priority, Confidence } from "@/types/domain";

const toneCls = {
  notstarted: "bg-st-notstarted-bg text-st-notstarted border-bd",
  progress: "bg-st-progress-bg text-st-progress border-st-progress/20",
  completed: "bg-st-completed-bg text-st-completed border-st-completed/20",
  overdue: "bg-st-overdue-bg text-st-overdue border-st-overdue/20",
  escalated: "bg-st-escalated-bg text-st-escalated border-st-escalated/20",
  due: "bg-st-due-bg text-st-due border-st-due/20",
  ai: "bg-ai-bg text-ai-text border-ai-border",
  live: "bg-st-overdue-bg text-recording border-recording/30",
} as const;

type ToneKey = keyof typeof toneCls;

/* ---------- Action status ---------- */
const actionMap: Record<ActionStatus, { icon: AppIcon; tone: ToneKey }> = {
  "Not Started": { icon: CircleDashed, tone: "notstarted" },
  "In Progress": { icon: Loader, tone: "progress" },
  Completed: { icon: CheckCircle2, tone: "completed" },
  Overdue: { icon: AlertTriangle, tone: "overdue" },
  Escalated: { icon: ArrowUpCircle, tone: "escalated" },
  "No Further Action Required": { icon: CircleSlash, tone: "notstarted" },
  "Extension Requested": { icon: CalendarPlus, tone: "due" },
  "Extension Approved": { icon: CalendarClock, tone: "progress" },
};

export function StatusChip({ status, size = "m" }: { status: ActionStatus; size?: "s" | "m" }) {
  const { icon: Icon, tone } = actionMap[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${toneCls[tone]} ${
        size === "s" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs"
      }`}
    >
      <Icon size={size === "s" ? 12 : 13} aria-hidden />
      {status}
    </span>
  );
}

/* ---------- Meeting status ---------- */
const meetingMap: Record<MeetingStatus, { icon: AppIcon; tone: ToneKey }> = {
  Scheduled: { icon: Circle, tone: "notstarted" },
  "Agenda Published": { icon: Send, tone: "progress" },
  Live: { icon: Radio, tone: "live" },
  Processing: { icon: Loader, tone: "progress" },
  "Ready for Review": { icon: Sparkles, tone: "ai" },
  "Awaiting Chair Approval": { icon: Clock, tone: "due" },
  "Proceedings Issued": { icon: FileCheck2, tone: "completed" },
  Cancelled: { icon: XCircle, tone: "overdue" },
};

export function MeetingStatusChip({ status }: { status: MeetingStatus }) {
  const { icon: Icon, tone } = meetingMap[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${toneCls[tone]}`}
    >
      <Icon size={13} aria-hidden className={tone === "live" ? "animate-pulse" : undefined} />
      {status}
    </span>
  );
}

/* ---------- Priority ---------- */
export function PriorityChip({ priority }: { priority: Priority }) {
  if (priority === "Normal") {
    return (
      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${toneCls.notstarted}`}>
        Normal
      </span>
    );
  }
  const cls = priority === "Urgent" ? toneCls.overdue : toneCls.due;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      <Flag size={12} aria-hidden />
      {priority}
      {priority === "Urgent" && <span className="sr-only"> (marked by Chair)</span>}
    </span>
  );
}

/* ---------- Department tag ---------- */
export function DeptTag({
  name,
  color,
  variant = "default",
}: {
  name: string;
  color?: string;
  variant?: "default" | "ai" | "verified";
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
        variant === "ai"
          ? "border-ai-border bg-ai-bg text-ai-text"
          : "border-bd bg-subtle text-t1"
      }`}
      title={variant === "ai" ? "AI-suggested department" : undefined}
    >
      <span
        className="h-2 w-2 rounded-full shrink-0"
        style={{ background: color ?? "var(--primary-600)" }}
        aria-hidden
      />
      {name}
      {variant === "verified" && <BadgeCheck size={13} className="text-st-completed" aria-label="verified" />}
      {variant === "ai" && <Sparkles size={12} className="text-ai-icon" aria-label="AI suggested" />}
    </span>
  );
}

/* ---------- AI badge ---------- */
export function AiBadge({ verifiedBy, compact }: { verifiedBy?: string; compact?: boolean }) {
  if (verifiedBy) {
    return (
      <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${toneCls.completed}`}>
        <BadgeCheck size={13} aria-hidden />
        Verified by {verifiedBy}
      </span>
    );
  }
  return (
    <span
      title="Generated by AI from the meeting recording. Please verify before approval."
      tabIndex={0}
      className="inline-flex items-center gap-1 rounded-full border border-ai-border bg-ai-bg px-2 py-0.5 text-[11px] font-semibold text-ai-text"
    >
      <Sparkles size={11} aria-hidden />
      AI{!compact && <span className="sr-only"> generated — verify before approval</span>}
    </span>
  );
}

/* ---------- Confidence ---------- */
export function ConfidenceMeter({ level, pct }: { level: Confidence; pct?: number }) {
  const n = level === "High" ? 3 : level === "Medium" ? 2 : 1;
  const activeColor = level === "High" ? "bg-st-completed" : level === "Medium" ? "bg-st-due" : "bg-st-overdue";
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-medium text-t2"
      aria-label={`${level} confidence${pct ? ` ${pct}%` : ""}`}
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={`h-1.5 w-1.5 rounded-full ${i <= n ? activeColor : "bg-bd-strong"}`}
          />
        ))}
      </span>
      {level}
      {pct ? ` · ${pct}%` : ""}
    </span>
  );
}

/* ---------- Countdown pill ---------- */
export function Countdown({ label, urgent }: { label: string; urgent?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
        urgent
          ? "border-st-overdue/30 bg-st-overdue-bg text-st-overdue"
          : "border-primary-100 bg-primary-50 text-primary-700"
      }`}
    >
      <Clock size={14} aria-hidden />
      {label}
    </span>
  );
}

/* ---------- Days left / overdue badge ---------- */
export function DaysBadge({ days }: { days: number }) {
  const n = (d: number) => `${d} day${d === 1 ? "" : "s"}`;
  if (days < 0) return <span className="text-xs font-semibold text-st-overdue tabular-nums">{n(Math.abs(days))} overdue</span>;
  if (days <= 3) return <span className="text-xs font-semibold text-st-due tabular-nums">{days === 0 ? "Due today" : `${n(days)} left`}</span>;
  return <span className="text-xs font-medium text-t2 tabular-nums">{n(days)} left</span>;
}
