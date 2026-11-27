"use client";

import { usePortal } from "@/providers/PortalProvider";
import type { Detection } from "@/types/portal";
import { useState } from "react";
import { CalendarClock, Check } from "@/components/icons";
import Button from "@/components/ui/Button";
import { AiBadge, ConfidenceMeter, DeptTag } from "@/components/ui/Chips";
import { Textarea } from "@/components/ui/Form";

export default function DetectionCard({
  d,
  onDecide,
  onEdit,
}: {
  d: Detection;
  onDecide: (id: string, s: Detection["state"]) => void;
  onEdit: (text: string) => void;
}) {
  const { deptById, office, transcript: script } = usePortal();
  const [editing, setEditing] = useState(false);
  const dept = d.dept ? deptById(d.dept) : null;

  if (d.state === "rejected") {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-bd bg-sunken/60 px-3 py-2 text-xs text-t2">
        <span className="truncate">Rejected: {d.text}</span>
        <button
          type="button"
          onClick={() => onDecide(d.id, "pending")}
          className="shrink-0 font-semibold text-primary-600 hover:underline cursor-pointer"
        >
          Undo
        </button>
      </div>
    );
  }

  return (
    <article
      className={`flex flex-col gap-2.5 rounded-lg border p-3.5 transition-colors ${
        d.state === "accepted" ? "border-st-completed/30 bg-st-completed-bg/25" : "border-ai-border bg-ai-bg/25"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2">
          {d.state === "accepted" ? <AiBadge verifiedBy={`${office.section.officer}, now`} /> : <AiBadge compact />}
          <span className="rounded bg-surface px-1.5 py-0.5 text-[11px] font-semibold text-t2 border border-bd">
            {d.kind}
          </span>
        </span>
        {d.state === "pending" && <ConfidenceMeter level={d.confidence} />}
      </div>

      {editing ? (
        <Textarea label="Edit before accepting" rows={2} value={d.text} onChange={(e) => onEdit(e.target.value)} />
      ) : (
        <p className="text-sm font-medium text-t1 leading-snug">{d.text}</p>
      )}

      <span className="text-[11px] text-t3">
        Source: transcript at {script[Math.min(d.atLine, script.length) - 1]?.t}
      </span>

      {(dept || d.officer || d.agendaNo) && (
        <div className="flex flex-wrap items-center gap-2">
          {d.agendaNo && (
            <span
              title={d.agendaTitle}
              className="inline-flex items-center rounded bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700 border border-primary-100 max-w-full truncate"
            >
              Agenda #{d.agendaNo}{d.agendaTitle ? ` · ${d.agendaTitle}` : ""}
            </span>
          )}
          {dept && <DeptTag name={dept.short} color={dept.color} variant={d.state === "accepted" ? "verified" : "ai"} />}
          {d.officer && <span className="text-xs text-t2">{d.officer}</span>}
        </div>
      )}

      {d.deadline && (
        <span className="inline-flex items-center gap-1.5 text-xs text-t2">
          <CalendarClock size={13} className="text-primary-600" aria-hidden /> “{d.deadline}” →{" "}
          <strong className="text-t1">{d.parsed}</strong>
        </span>
      )}

      {d.state === "pending" && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <Button size="s" icon={Check} onClick={() => onDecide(d.id, "accepted")}>
            Accept
          </Button>
          <Button size="s" variant="secondary" onClick={() => setEditing(!editing)}>
            {editing ? "Done" : "Edit"}
          </Button>
          <Button size="s" variant="ghost" onClick={() => onDecide(d.id, "rejected")}>
            Reject
          </Button>
        </div>
      )}
    </article>
  );
}
