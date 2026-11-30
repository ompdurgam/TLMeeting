import AppLink from "./AppLink";
import { ArrowRight, TrendingDown, TrendingUp, Sparkles, type AppIcon } from "@/components/icons";
import Button from "./Button";
import { AiBadge } from "./Chips";
import Sparkline from "@/components/charts/Sparkline";

/* ---------- Card ---------- */
export function Card({
  title,
  subtitle,
  actions,
  footer,
  children,
  ai,
  verifiedBy,
  pad = true,
  className = "",
  id,
}: {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  footer?: { label: string; href: string };
  children?: React.ReactNode;
  ai?: boolean;
  verifiedBy?: string;
  pad?: boolean;
  className?: string;
  id?: string;
}) {
  return (
    <section
      aria-labelledby={id ? `${id}-t` : undefined}
      className={`flex min-w-0 flex-col overflow-x-clip rounded-lg border ${
        ai
          ? "border-ai-border bg-surface"
          : "border-bd bg-surface"
      } ${className}`}
    >
      {(title || actions) && (
        <header className="flex flex-col gap-3 border-b border-bd/80 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:px-5 sm:py-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              {ai && <Sparkles size={17} className="text-ai-icon" aria-hidden />}
              {title && (
                <h2 className="text-base font-semibold text-t1 tracking-tight" id={id ? `${id}-t` : undefined}>
                  {title}
                </h2>
              )}
              {ai && <AiBadge compact verifiedBy={verifiedBy} />}
            </div>
            {subtitle && <p className="text-sm text-t2">{subtitle}</p>}
          </div>
          {actions && <div className="flex max-w-full flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={pad ? "flex-1 min-w-0 p-4 sm:p-5" : "flex-1 min-w-0"}>{children}</div>
      {footer && (
        <footer className="flex items-center justify-end border-t border-bd/80 bg-subtle/50 px-4 py-2.5 sm:px-5 rounded-b-xl">
          <Button variant="ghost" size="s" href={footer.href} iconRight={ArrowRight}>
            {footer.label}
          </Button>
        </footer>
      )}
    </section>
  );
}

/* ---------- KPI stat card ---------- */
export type KpiTone = "neutral" | "overdue" | "due" | "completed" | "escalated" | "progress";

const toneBorder: Record<KpiTone, string> = {
  neutral: "border-l-primary-600",
  overdue: "border-l-st-overdue",
  due: "border-l-st-due",
  completed: "border-l-st-completed",
  escalated: "border-l-st-escalated",
  progress: "border-l-st-progress",
};

const toneIcon: Record<KpiTone, string> = {
  neutral: "bg-primary-50 text-primary-600",
  overdue: "bg-st-overdue-bg text-st-overdue",
  due: "bg-st-due-bg text-st-due",
  completed: "bg-st-completed-bg text-st-completed",
  escalated: "bg-st-escalated-bg text-st-escalated",
  progress: "bg-st-progress-bg text-st-progress",
};

export function KpiCard({
  label,
  value,
  unit,
  delta,
  deltaGood,
  spark,
  tone = "neutral",
  href,
  icon: Icon,
}: {
  label: string;
  value: string;
  unit?: string;
  delta?: string;
  deltaGood?: boolean;
  spark?: number[];
  tone?: KpiTone;
  href?: string;
  icon?: AppIcon;
}) {
  const up = delta?.startsWith("▲");
  const inner = (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-t2">{label}</span>
        {Icon && (
          <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${toneIcon[tone]}`}>
            <Icon size={16} aria-hidden />
          </span>
        )}
      </div>
      <div className="flex items-end justify-between gap-2">
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tracking-tight text-t1 tabular-nums">{value}</span>
          {unit && <span className="text-sm text-t2">{unit}</span>}
        </div>
        {spark && spark.length > 1 && <Sparkline data={spark} w={48} h={24} />}
      </div>
      {delta && (
        <div className="flex items-center gap-1.5 text-xs">
          <span
            className={`inline-flex items-center gap-1 font-semibold ${
              deltaGood ? "text-st-completed" : "text-st-overdue"
            }`}
          >
            {up ? <TrendingUp size={13} aria-hidden /> : <TrendingDown size={13} aria-hidden />}
            {delta.replace(/^[▲▼]\s?/, "")}
          </span>
          <span className="text-t3">vs last meeting</span>
        </div>
      )}
    </div>
  );

  const shell = `rounded-lg border border-bd border-t-3 ${toneBorder[tone].replace("border-l-", "border-t-")} bg-surface transition-colors ${
    href ? "hover:border-bd-strong hover:bg-subtle/40" : ""
  }`;

  return href ? (
    <AppLink href={href} className={`block ${shell}`} aria-label={`${label}: ${value}. View items`}>
      {inner}
    </AppLink>
  ) : (
    <div className={shell}>{inner}</div>
  );
}

/* ---------- Progress bar ---------- */
const barTone: Record<"primary" | "completed" | "due" | "overdue" | "accent", string> = {
  primary: "bg-primary-600",
  completed: "bg-st-completed-fill",
  due: "bg-st-due-fill",
  overdue: "bg-st-overdue-fill",
  accent: "bg-accent-fill",
};

export function Progress({
  value,
  max = 100,
  tone = "primary",
  label,
}: {
  value: number;
  max?: number;
  tone?: "primary" | "completed" | "due" | "overdue" | "accent";
  label?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className="h-2 w-full overflow-hidden rounded-full bg-sunken"
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${barTone[tone]}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/* ---------- Avatar ---------- */
export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const initials = name
    .replace(/^Officer\s+/i, "")
    .split(/[\s.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-primary-100 font-semibold text-primary-700 select-none"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      aria-hidden
    >
      {initials}
    </span>
  );
}

export function Person({ name, designation }: { name: string; designation?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5 min-w-0">
      <Avatar name={name} />
      <span className="flex flex-col min-w-0">
        <span className="text-sm font-semibold text-t1 truncate">{name}</span>
        {designation && <span className="text-xs text-t2 truncate">{designation}</span>}
      </span>
    </span>
  );
}

/* ---------- Empty state ---------- */
export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: AppIcon;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 px-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sunken text-t2">
        <Icon size={24} aria-hidden />
      </span>
      <p className="text-base font-semibold text-t1">{title}</p>
      <p className="max-w-md text-sm text-t2">{text}</p>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

/* ---------- KPI row ---------- */
export function KpiRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
      {children}
    </div>
  );
}

/* ---------- Page header ---------- */
export function PageHeader({
  crumbs,
  title,
  status,
  description,
  actions,
}: {
  crumbs?: { label: string; href?: string }[];
  title: React.ReactNode;
  status?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 pb-1 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-t2">
            {crumbs.map((c, i) => (
              <span key={i} className="inline-flex items-center gap-1.5">
                {i > 0 && <span className="text-t3">/</span>}
                {c.href ? (
                  <AppLink href={c.href} className="hover:text-primary-600 transition-colors">
                    {c.label}
                  </AppLink>
                ) : (
                  <span aria-current="page" className="font-medium text-t1">
                    {c.label}
                  </span>
                )}
              </span>
            ))}
          </nav>
        )}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-t1">{title}</h1>
          {status}
        </div>
        {description && <p className="text-sm text-t2 max-w-3xl">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">{actions}</div>}
    </div>
  );
}
