"use client";

import { usePortal } from "@/providers/PortalProvider";
import type { AgendaItem, OfficeContent, PortalActionPoint } from "@/types/portal";
import Attachments from "@/components/records/Attachments";
import { Circle, ImageIcon, MapPin } from "@/components/icons";
import { Progress } from "@/components/ui/Card";
import { StatusChip } from "@/components/ui/Chips";

export function RecordedItemContext({ item }: { item?: AgendaItem }) {
  const { deptById, actionPoints, departmentItems } = usePortal();
  const ap =
    actionPoints.find((a) => a.title === item?.title && a.dept === item?.dept) ??
    actionPoints.find((a) => a.title === item?.title);
  if (!item || !ap) return <p className="text-sm text-t2">No earlier record for this item.</p>;
  const deptItem = departmentItems.find((d) => d.id === ap.id);
  const atrRemark = deptItem?.remark?.trim();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-t2">Status</span>
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip status={ap.status} />
          <span className="font-mono text-xs text-t3">{ap.id}</span>
          {ap.deadline && <span className="text-xs text-t2">· Due {ap.deadline}</span>}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-t2">Action taken / Department ATR</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              deptItem?.updated ? "bg-st-completed-bg text-st-completed" : "bg-subtle text-t3"
            }`}
          >
            {deptItem?.updated ? "Submitted" : "Pending"}
          </span>
        </div>
        <div className="rounded-lg border border-bd bg-subtle p-2.5 text-xs text-t1 leading-relaxed">
          {atrRemark || <span className="text-t3">No ATR response submitted by the department yet.</span>}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-t2">Uploaded documents</span>
        <Attachments actionPoint={ap.id} readOnly />
      </div>

      {ap.lastInstruction && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-t2">Previous instructions</span>
          <ul className="space-y-2 text-xs text-t1">
            <li className="rounded-lg border border-bd bg-subtle p-2.5">
              <strong className="text-primary-700">{ap.meeting}</strong> {ap.lastInstruction}
            </li>
          </ul>
        </div>
      )}

      <p className="text-xs text-t2">
        {deptById(ap.dept).name} · {ap.officer.name}
      </p>
    </div>
  );
}

export default function ItemContext({
  context,
  point,
}: {
  context: NonNullable<OfficeContent["itemContext"]>;
  point: PortalActionPoint;
}) {
  const { deptById } = usePortal();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-t2">Status</span>
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip status={point.status} />
          <span className="text-xs text-t2">
            {`${point.id} · ${-point.daysLeft} days overdue · Escalation L${point.escalation}`}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-t2">Previous instructions</span>
        <ul className="space-y-2 text-xs text-t1">
          {context.instructions.map(([when, text]) => (
            <li key={when} className="rounded-lg border border-bd bg-subtle p-2.5">
              <strong className="text-primary-700">{when}:</strong> {text}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-t2">{`Department update · ${context.update.date}`}</span>
        <p className="text-xs text-t1 leading-relaxed">{context.update.text}</p>
        <Progress value={context.update.progress} label="Progress" />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-t2">Proof uploaded</span>
        <div className="grid grid-cols-2 gap-2">
          {context.proofs.map((p) => (
            <span
              key={p}
              className="flex items-center gap-2 rounded-lg border border-bd bg-subtle px-2.5 py-2 text-xs text-t1"
            >
              <ImageIcon size={15} className="shrink-0 text-primary-600" aria-hidden />
              <span className="truncate">{p}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-t2">Geo-tagged photos</span>
        <div
          role="img"
          aria-label="Map with 3 geo-tagged photo locations"
          className="relative h-28 overflow-hidden rounded-lg border border-bd bg-subtle"
        >
          {[
            [28, 40],
            [55, 62],
            [72, 30],
          ].map(([x, y], i) => (
            <span
              key={i}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-primary-600"
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              <MapPin size={18} aria-hidden />
            </span>
          ))}
          <span
            className="absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primary-600 text-[11px] font-bold text-on-primary shadow"
            style={{ left: "45%", top: "20%" }}
          >
            3
          </span>
        </div>
      </div>

      <p className="inline-flex items-center gap-1.5 text-xs text-t2">
        <Circle size={8} aria-hidden /> {`${deptById(point.dept).name} · ${point.officer.name}`}
      </p>
    </div>
  );
}
