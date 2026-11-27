"use client";

import { api } from "@/lib/apiClient";
import { useChange, useActionPoints, usePortal } from "@/providers/PortalProvider";
import Link from "@/components/ui/AppLink";
import { ArrowUpCircle, Bell, CheckCircle2, OpenExternal, PlusCircle, RefreshCw } from "@/components/icons";
import Button from "@/components/ui/Button";
import { DaysBadge, DeptTag, PriorityChip, StatusChip } from "@/components/ui/Chips";
import { Timeline, type TimelineEvent } from "@/components/ui/Flow";
import { Drawer } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";
import Lifecycle from "./Lifecycle";
import s from "./records.module.css";

/** The contextual record drawer used by every table that lists action points. */
export default function ActionPointDrawer({ id, onClose, onlyDept }: { id: string | null; onClose: () => void; onlyDept?: string }) {
  const { office, audit, deptById } = usePortal();
  const toast = useToast();
  const run = useChange();
  const all = useActionPoints(onlyDept);
  const ap = all.find((a) => a.id === id);
  if (!ap) return null;
  const d = deptById(ap.dept);
  const related = all.filter((a) => a.id !== ap.id && a.dept === ap.dept).slice(0, 3);
  const events: TimelineEvent[] = [
    ...audit
      .filter((e) => e.target === ap.id)
      .map((e) => ({ icon: RefreshCw, title: e.what, actor: e.who, time: e.at, body: e.before ? `${e.before} → ${e.after}` : undefined })),
    ...(ap.escalation > 0 ? [{ icon: ArrowUpCircle, tone: "escalated" as const, title: `Escalated to level ${ap.escalation}`, actor: "System", time: ap.updated }] : []),
    { icon: CheckCircle2, tone: "completed" as const, title: "Last update received", actor: ap.officer.name, time: ap.updated },
    { icon: PlusCircle, tone: "ai" as const, title: `Created from TL Meeting ${ap.meeting}`, actor: `AI-detected · verified by ${office.section.officer}`, time: ap.meeting.split("· ")[1] ?? "" },
  ];
  return (
    <Drawer
      open
      onClose={onClose}
      width={540}
      title={ap.title}
      subtitle={
        <span className="row g8 wrap">
          <span className="mono strong">{ap.id}</span>
          <StatusChip status={ap.status} size="s" />
          <PriorityChip priority={ap.priority} />
        </span>
      }
      footer={
        <>
          {!onlyDept && <Button variant="secondary" icon={Bell} onClick={async () => (await run(() => api("POST", "/messages/remind", { actionPoints: [ap.id] }))) && toast(`Reminder sent to ${ap.officer.name}`)}>
            Send reminder
          </Button>}
          <Button icon={OpenExternal} href={`/actions/${ap.id}`}>
            Open full record
          </Button>
        </>
      }
    >
      <dl className={s.facts}>
        <div>
          <dt>Department</dt>
          <dd>
            <DeptTag name={d.short} color={d.color} />
          </dd>
        </div>
        <div>
          <dt>Responsible officer</dt>
          <dd>
            {ap.officer.name}, {ap.officer.designation}
          </dd>
        </div>
        <div>
          <dt>Deadline</dt>
          <dd>
            {ap.deadline} {ap.stage !== "Closed" && <DaysBadge days={ap.daysLeft} />}
          </dd>
        </div>
        <div>
          <dt>Source</dt>
          <dd>
            {ap.source} · {ap.meeting}
          </dd>
        </div>
        <div>
          <dt>e-Office file</dt>
          <dd className="mono">{ap.fileNo}</dd>
        </div>
        <div>
          <dt>Last update</dt>
          <dd>{ap.updated}</dd>
        </div>
      </dl>
      <section className="stack g8">
        <h3 className="label">Chair&apos;s instruction</h3>
        <blockquote className={s.quote}>“{ap.lastInstruction}”</blockquote>
      </section>
      <section className="stack g8">
        <h3 className="label">Lifecycle</h3>
        <Lifecycle stage={ap.stage} />
      </section>
      <section className="stack g8">
        <h3 className="label">Activity</h3>
        <Timeline events={events} />
      </section>
      {related.length > 0 && (
        <section className="stack g8">
          <h3 className="label">Related records in {d.short}</h3>
          <ul className={s.related}>
            {related.map((x) => (
              <li key={x.id}>
                <Link href={`/actions/${x.id}`}>
                  {x.id} · {x.title}
                </Link>
                <StatusChip status={x.status} size="s" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </Drawer>
  );
}
