"use client";

import { usePortal } from "@/providers/PortalProvider";
import type { TranscriptLine } from "@/types/portal";
import { useMemo } from "react";
import { UserPlus } from "@/components/icons";
import { Avatar } from "@/components/ui/Card";

const markCls: Record<string, string> = {
  decision: "rounded bg-st-completed-bg px-1 text-st-completed font-medium",
  action: "rounded bg-primary-50 px-1 text-primary-700 font-medium",
  deadline: "rounded bg-st-due-bg px-1 text-st-due font-medium",
};

export default function TranscriptLineItem({
  line,
  translate,
  assignedTo,
  assigning,
  onAssign,
  onPick,
  fresh,
}: {
  line: TranscriptLine;
  translate: boolean;
  assignedTo?: string;
  assigning: boolean;
  onAssign: () => void;
  onPick: (name: string) => void;
  fresh: boolean;
}) {
  const { departments } = usePortal();
  const name = line.speaker?.name ?? assignedTo;
  const parts = useMemo(() => {
    if (!line.marks) return [line.text];
    let out: (string | { text: string; kind: string })[] = [line.text];
    for (const m of line.marks) {
      out = out.flatMap((p) => {
        if (typeof p !== "string" || !p.includes(m.text)) return [p];
        const [a, ...rest] = p.split(m.text);
        return [a, { text: m.text, kind: m.kind }, rest.join(m.text)];
      });
    }
    return out;
  }, [line]);

  const original = line.lang === "HI" ? line.text.match(/\[(.*?)\s—/)?.[1] : undefined;

  return (
    <article
      className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${
        fresh ? "border-primary-500/40 bg-primary-50/30" : "border-bd/70 bg-subtle/30"
      }`}
    >
      <span className="shrink-0 pt-0.5 font-mono text-xs text-t3 tabular-nums">{line.t}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          {name ? (
            <>
              <Avatar name={name} size={22} />
              <span className="text-xs font-semibold text-t1">{name}</span>
              <span className="text-[11px] text-t3">{line.speaker?.designation ?? "Assigned manually"}</span>
            </>
          ) : (
            <span className="relative inline-flex items-center">
              <button
                type="button"
                onClick={onAssign}
                aria-expanded={assigning}
                className="inline-flex items-center gap-1 rounded-md border border-bd bg-surface px-2 py-0.5 text-xs font-medium text-primary-600 hover:bg-sunken cursor-pointer"
              >
                <UserPlus size={13} aria-hidden /> Unknown speaker – assign
              </button>
              {assigning && (
                <span
                  role="menu"
                  className="absolute left-0 top-7 z-20 flex w-56 flex-col rounded-lg border border-bd bg-surface p-1 shadow-lg"
                >
                  {departments
                    .slice(0, 3)
                    .map((d) => `${d.hod} · ${d.short}`)
                    .map((o) => (
                      <button
                        key={o}
                        type="button"
                        role="menuitem"
                        onClick={() => onPick(o.split(" · ")[0])}
                        className="rounded-md px-2.5 py-1.5 text-left text-xs text-t1 hover:bg-sunken cursor-pointer"
                      >
                        {o}
                      </button>
                    ))}
                </span>
              )}
            </span>
          )}
          {line.agendaNo && (
            <span className="inline-flex items-center rounded bg-primary-50 px-1.5 py-0.5 text-[10px] font-semibold text-primary-700 border border-primary-200 max-w-52 truncate">
              Agenda #{line.agendaNo}
              {line.agendaTitle ? ` · ${line.agendaTitle}` : ""}
            </span>
          )}
          <span className="ml-auto rounded bg-sunken px-1.5 py-0.5 text-[10px] font-semibold text-t2">
            {line.lang === "HI" ? "HI" : "EN"}
          </span>
        </div>

        <div className={translate && original ? "grid grid-cols-1 gap-3 sm:grid-cols-2" : ""}>
          <p className="text-sm leading-relaxed text-t1">
            {parts.map((p, i) =>
              typeof p === "string" ? (
                <span key={i}>{p}</span>
              ) : (
                <mark
                  key={i}
                  className={markCls[p.kind] ?? ""}
                  title={p.kind === "decision" ? "Decision" : p.kind === "action" ? "Action" : "Deadline"}
                >
                  {p.text}
                </mark>
              ),
            )}
          </p>
          {translate && original && (
            <p className="text-xs leading-relaxed text-t2 border-l border-bd pl-3">Original (Hindi): {original}</p>
          )}
        </div>
      </div>
    </article>
  );
}
