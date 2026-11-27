"use client";

import { api } from "@/lib/apiClient";
import { useChange, usePortal } from "@/providers/PortalProvider";
import { useToast } from "@/providers/ToastProvider";
import Link from "@/components/ui/AppLink";
import { FileText, MessageCircle, Users } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Person } from "@/components/ui/Card";
import { StatusChip } from "@/components/ui/Chips";
import { Drawer } from "@/components/ui/Overlay";
import { AiBlock } from "@/components/ui/AiCard";
import { Gauge } from "@/components/charts/Charts";
import type { Department } from "@/types/domain";
import RankTrend from "./RankTrend";

export default function DepartmentDrawer({ dept, onClose }: { dept: Department | null; onClose: () => void }) {
  const { actionPoints, departments, headTitle } = usePortal();
  const toast = useToast();
  const run = useChange();
  const items = dept ? actionPoints.filter((a) => a.dept === dept.id) : [];

  return (
    <Drawer
      open={!!dept}
      onClose={onClose}
      width={560}
      title={dept?.name}
      subtitle={dept && `HoD: ${dept.hod} · Rank ${dept.rank} of ${departments.length}`}
      footer={
        <>
          <Button variant="secondary" href={`/actions?dept=${dept?.id ?? ""}`}>
            All action points
          </Button>
          <Button
            icon={MessageCircle}
            onClick={async () =>
              dept &&
              (await run(() => api("POST", "/messages/remind", { departments: [dept.id] }))) &&
              toast(`Reminder sent to ${dept.short}`)
            }
          >
            Remind department
          </Button>
        </>
      }
    >
      {dept && (
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-6">
            <Gauge value={dept.index} size={128} />
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-t2">Performance index</span>
              <span className="text-2xl font-bold text-t1 tabular-nums">{dept.index} / 100</span>
              <RankTrend n={dept.trend} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Total", dept.total, "text-t1"],
              ["Completed", dept.completed, "text-st-completed"],
              ["Pending", dept.pending, "text-primary-600"],
              ["Overdue", dept.overdue, "text-st-overdue"],
            ].map(([l, v, c]) => (
              <div key={l as string} className="flex flex-col rounded-xl border border-bd bg-subtle p-3">
                <span className="text-xs text-t2">{l}</span>
                <span className={`text-xl font-bold tabular-nums ${c}`}>{v}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2.5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-t1">
              <Users size={16} className="text-primary-600" aria-hidden /> Officers
            </h3>
            <div className="flex flex-col gap-2 rounded-xl border border-bd p-3">
              <Person name={dept.hod} designation={headTitle} />
              <Person name={dept.nodal} designation="Nodal Officer, TL" />
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-t1">
              <FileText size={16} className="text-primary-600" aria-hidden /> Action points
            </h3>
            {items.length === 0 ? (
              <p className="text-sm text-t2">No open action points in the current sample.</p>
            ) : (
              <div className="divide-y divide-bd rounded-xl border border-bd">
                {items.map((a) => (
                  <Link
                    key={a.id}
                    href={`/actions/${a.id}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-subtle/60 transition-colors"
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-sm font-medium text-t1 truncate">{a.title}</span>
                      <span className="text-xs text-t2">
                        {a.id} · Due {a.deadline}
                      </span>
                    </span>
                    <StatusChip status={a.status} size="s" />
                  </Link>
                ))}
              </div>
            )}
          </div>

          <AiBlock title="AI note">
            {dept.trend < 0
              ? `${dept.short} has slipped ${Math.abs(dept.trend)} places since the last meeting; ${dept.ageing[3]} items are older than 60 days.`
              : `${dept.short} improved its closure rate; ${dept.ageing[3]} items remain older than 60 days.`}
          </AiBlock>
        </div>
      )}
    </Drawer>
  );
}
