"use client";

import { usePortal } from "@/providers/PortalProvider";
import Link from "@/components/ui/AppLink";
import { TrendingDown, TrendingUp } from "@/components/icons";
import { Card, KpiCard, KpiRow, PageHeader, Progress } from "@/components/ui/Card";
import { Gauge } from "@/components/charts/Charts";

export default function DepartmentsView() {
  const { departments, office } = usePortal();
  const ranked = [...departments].sort((a, b) => a.rank - b.rank);
  const total = departments.reduce((n, d) => n + d.total, 0);
  const done = departments.reduce((n, d) => n + d.completed, 0);
  const overdue = departments.reduce((n, d) => n + d.overdue, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Departments"
        description={`Departments reviewed by ${office.designation}. Open a department to see its TL action points.`}
      />

      <KpiRow>
        <KpiCard label="Departments" value={String(departments.length)} />
        <KpiCard label="Action points" value={String(total)} />
        <KpiCard label="Completed" value={`${Math.round((done / total) * 100)}%`} tone="completed" />
        <KpiCard label="Overdue" value={String(overdue)} tone="overdue" href="/actions?view=overdue" />
      </KpiRow>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ranked.map((d) => (
          <Link
            key={d.id}
            href={`/actions?dept=${d.id}`}
            className="group flex flex-col gap-4 rounded-2xl border border-bd bg-surface p-5 shadow-xs transition-all hover:border-primary-500/50 hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-t2">
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: d.color }} />
                  Rank #{d.rank}
                </span>
                <span className="text-base font-bold text-t1 group-hover:text-primary-600 transition-colors">
                  {d.name}
                </span>
                <span className="text-xs text-t2 truncate">{d.hod}</span>
              </div>
              <Gauge value={d.index} size={84} label="Index" />
            </div>

            <Progress
              value={d.completed}
              max={d.total}
              tone={d.index >= 70 ? "completed" : d.index >= 50 ? "due" : "overdue"}
              label={`${d.name} completion`}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-bd/80 pt-3 text-xs text-t2 tabular-nums">
              <span>
                <strong className="text-t1">{d.pending}</strong> pending
              </span>
              <span className={d.overdue >= 10 ? "text-st-overdue font-semibold" : ""}>
                <strong>{d.overdue}</strong> overdue
              </span>
              <span>
                <strong className="text-t1">{d.avgDays}</strong> avg days
              </span>
              <span className={`inline-flex items-center gap-1 font-semibold ${d.trend >= 0 ? "text-st-completed" : "text-st-overdue"}`}>
                {d.trend >= 0 ? <TrendingUp size={13} aria-hidden /> : <TrendingDown size={13} aria-hidden />}
                {Math.abs(d.trend)}
              </span>
            </div>
          </Link>
        ))}
      </div>

      <Card title="How the index is calculated">
        <p className="text-sm text-t2">
          Closure rate (40%) · Updates submitted before the cut-off (25%) · Ageing of open items (20%) · Extensions
          requested (15%). Recalculated after every meeting.
        </p>
      </Card>
    </div>
  );
}
