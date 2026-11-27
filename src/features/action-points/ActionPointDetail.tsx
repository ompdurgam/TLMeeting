"use client";

import Attachments from "@/components/records/Attachments";
import { useActionPoints, useChange, usePortal } from "@/providers/PortalProvider";
import { api } from "@/lib/apiClient";
import { addDays, toDmy, toIso } from "@/lib/dates";
import type { PortalActionPoint } from "@/types/portal";
import Link from "@/components/ui/AppLink";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpCircle,
  Bell,
  CalendarPlus,
  CheckCheck,
  FileText,
  Link2,
  Lock,
  MessageCircle,
  PlusCircle,
  Quote,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Upload,
} from "@/components/icons";
import Button from "@/components/ui/Button";
import { Avatar, Card, EmptyState, PageHeader } from "@/components/ui/Card";
import { DaysBadge, DeptTag, PriorityChip, StatusChip } from "@/components/ui/Chips";
import { Channel, DeliveryStatus } from "@/components/ui/Extras";
import { EscalationLadder, Timeline, type TimelineEvent } from "@/components/ui/Flow";
import { Input, Select, Textarea } from "@/components/ui/Form";
import { Alert, Drawer, Modal } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";
import Lifecycle from "@/components/records/Lifecycle";
import type { ActionStatus, Role } from "@/types/domain";

type Panel = null | "status" | "extension";

export default function ActionPointDetail({ id, role }: { id: string; role: Role }) {
  const ap = useActionPoints().find((a) => a.id === id);
  return ap ? (
    <Detail ap={ap} role={role} />
  ) : (
    <EmptyState icon={FileText} title="Record not found" text="It may have been removed by Reset demo data." />
  );
}

function Detail({ ap, role }: { ap: PortalActionPoint; role: Role }) {
  const { office, audit, extensions, content, today, deptById } = usePortal();
  const sample = content.actionRecord;
  const run = useChange();
  const related = useActionPoints(ap.dept)
    .filter((a) => a.id !== ap.id)
    .slice(0, 3);
  const change = (body: object) => run(() => api("PATCH", `/action-points/${ap.id}`, body));
  const [ask, setAsk] = useState<null | "close" | "reopen" | "escalate">(null);
  const [newStatus, setNewStatus] = useState<ActionStatus>("In Progress");
  const [remark, setRemark] = useState("");
  const toast = useToast();
  const dept = deptById(ap.dept);
  const status = ap.status;
  const canVerify = role === "section" || role === "chair";
  const level = ap.escalation;
  const [ext, setExt] = useState({
    date: toIso(addDays(today.date, 25)),
    reason: "Waiting on another department",
    explanation: "",
  });
  const earlier = extensions
    .filter((x) => x.ap === ap.id)
    .reduce((n, x) => Math.max(n, x.previous + (x.state === "Approved" ? 1 : 0)), 0);
  const [panel, setPanel] = useState<Panel>(null);
  const [comment, setComment] = useState("");
  const closed = ap.stage === "Closed";

  const recorded: TimelineEvent[] = audit
    .filter((e) => e.target === ap.id)
    .map((e) => ({
      icon:
        e.what === "Comment added"
          ? MessageCircle
          : e.what.startsWith("Escalated")
            ? ArrowUpCircle
            : e.what.startsWith("Proof")
              ? Upload
              : RefreshCw,
      tone: "primary",
      title: e.what,
      actor: e.who,
      time: e.at,
      body: e.note ?? (e.before ? `${e.before} → ${e.after}` : undefined),
    }));

  const icons = { escalated: ArrowUpCircle, update: RefreshCw, reminder: CheckCheck };
  const events: TimelineEvent[] = [
    ...recorded,
    ...(sample?.events ?? []).map((e): TimelineEvent => ({
      icon: icons[e.kind as keyof typeof icons] ?? RefreshCw,
      tone: e.kind === "escalated" ? "escalated" : "primary",
      title: e.delivery ? (
        <span className="inline-flex items-center gap-2">
          {e.title} <DeliveryStatus status={e.delivery} />
        </span>
      ) : (
        e.title
      ),
      actor: e.actor,
      time: e.time,
      body: e.body,
    })),
    {
      icon: PlusCircle,
      tone: "ai",
      title: `Created from TL Meeting ${ap.meeting}`,
      actor: `AI-detected · verified by ${office.section.officer}`,
      time: ap.meeting.split("· ")[1],
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[{ label: "TL Register", href: "/actions" }, { label: ap.id }]}
        title={ap.title}
        status={<StatusChip status={status} />}
        description={
          <span className="inline-flex flex-wrap items-center gap-3 text-xs sm:text-sm">
            <span className="font-mono font-bold text-t1">{ap.id}</span>
            <PriorityChip priority={ap.priority} />
            <DeptTag name={dept.name} color={dept.color} variant="verified" />
            <span className="inline-flex items-center gap-1.5">
              <Avatar name={ap.officer.name} size={22} /> {ap.officer.name}, {ap.officer.designation}
            </span>
            <span>
              Deadline <strong className="text-t1">{ap.deadline}</strong>{" "}
              {!closed && <DaysBadge days={ap.daysLeft} />}
            </span>
          </span>
        }
      />

      {level > 0 && !closed && (
        <Card title="Escalation" subtitle="Overdue items escalate automatically. The current level is highlighted.">
          <EscalationLadder level={level} />
        </Card>
      )}

      <Card title="Lifecycle" subtitle="Completed means the officer has finished. Closed means the evidence has been verified.">
        <Lifecycle stage={ap.stage} />
      </Card>

      {closed && (
        <Alert tone="success" title="Verified and closed">
          The original deadline, extensions and evidence remain in the history.
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left 8 cols */}
        <div className="flex flex-col gap-6 lg:col-span-8 min-w-0">
          <Card title="Origin">
            <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-t3">Meeting</span>
                <Link
                  href={`/meetings/m${ap.meeting.slice(1).split(" ")[0]}`}
                  className="text-sm font-semibold text-primary-600 hover:underline"
                >
                  TL Meeting {ap.meeting}
                </Link>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-t3">Agenda item</span>
                <span className="text-sm font-medium text-t1 line-clamp-2">{ap.title}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-t3">e-Office file</span>
                <span className="inline-flex items-center gap-1 text-sm font-mono text-t1">
                  <Link2 size={14} className="text-t3" aria-hidden /> {ap.fileNo}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-t3">Source type</span>
                <span className="text-sm font-medium text-t1">{ap.source}</span>
              </div>
            </div>

            <blockquote className="flex items-start gap-3 rounded-xl border border-primary-100 bg-primary-50/50 p-4">
              <Quote size={18} className="mt-0.5 shrink-0 text-primary-600" aria-hidden />
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-t1">“{ap.lastInstruction}”</p>
                <span className="text-xs text-t2">{`— ${office.designation}, in the meeting`}</span>
              </div>
            </blockquote>
          </Card>

          <Card title="Activity">
            <Timeline events={events} />
          </Card>

          <Card title="Updates & comments">
            {sample && (
              <ul className="mb-4 space-y-4">
                {sample.comments.map((c) => (
                  <li key={c.time} className="flex items-start gap-3">
                    <Avatar name={c.who} size={32} />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="text-xs font-semibold text-t1">
                        {c.who} <span className="font-normal text-t3">{`· ${c.role} · ${c.time}`}</span>
                      </span>
                      {c.voice ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 rounded-lg border border-bd bg-subtle px-3 py-2">
                            <span className="inline-flex items-center gap-0.5" aria-hidden>
                              {Array.from({ length: 30 }, (_, i) => (
                                <i
                                  key={i}
                                  className="w-0.5 rounded-full bg-primary-600"
                                  style={{ height: `${6 + ((i * 7) % 16)}px` }}
                                />
                              ))}
                            </span>
                            <span className="text-xs text-t2">{c.voice}</span>
                          </div>
                          <div className="rounded-lg border border-ai-border bg-ai-bg/40 p-2.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ai-text">
                              <Sparkles size={11} aria-hidden /> Transcribed from voice note
                            </span>
                            <p className="mt-1 text-xs text-t1">{c.text}</p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-t1">{c.text}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <form
              className="flex items-center gap-2 border-t border-bd pt-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!comment.trim()) return;
                change({ action: "comment", text: comment.trim() }).then((ok) => {
                  if (!ok) return;
                  setComment("");
                  toast("Comment posted");
                });
              }}
            >
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write a comment…"
                aria-label="Write a comment"
                className="h-10 flex-1 rounded-lg border border-bd-strong bg-surface px-3 text-sm text-t1 placeholder:text-t3 focus:border-primary-600 focus:outline-none"
              />
              <Button type="submit" icon={Send} disabled={!comment.trim()}>
                Post
              </Button>
            </form>
          </Card>

          <Card title="Proof" subtitle="Files that show the work was done.">
            <Attachments actionPoint={ap.id} readOnly={closed} camera />
          </Card>
        </div>

        {/* Right 4 cols */}
        <aside className="flex flex-col gap-6 lg:col-span-4">
          <Card title="Actions">
            <div className="flex flex-col gap-2">
              <Button full icon={RefreshCw} disabled={closed} onClick={() => setPanel("status")}>
                Update status
              </Button>
              <Button full variant="secondary" icon={CalendarPlus} disabled={closed} onClick={() => setPanel("extension")}>
                Request extension
              </Button>
              <Button
                full
                variant="secondary"
                icon={ArrowUpCircle}
                disabled={closed || level >= 4}
                onClick={() => setAsk("escalate")}
              >
                Escalate
              </Button>
              {closed
                ? canVerify && (
                    <Button full variant="ghost" icon={RotateCcw} onClick={() => setAsk("reopen")}>
                      Reopen
                    </Button>
                  )
                : canVerify && (
                    <Button full variant="ghost" icon={Lock} onClick={() => setAsk("close")}>
                      Verify &amp; close
                    </Button>
                  )}
            </div>
          </Card>

          {sample?.dependency.actionPoint === ap.id && (
            <Card title="Dependencies">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <DeptTag
                  name={deptById(sample.dependency.from).short}
                  color={deptById(sample.dependency.from).color}
                />
                <span className="inline-flex items-center gap-1 text-xs text-t2">
                  <ArrowRight size={14} aria-hidden /> waiting on
                </span>
                <DeptTag name={deptById(sample.dependency.on).short} color={deptById(sample.dependency.on).color} />
              </div>
              <p className="text-xs text-t2">{sample.dependency.note}</p>
            </Card>
          )}

          {related.length > 0 && (
            <Card title="Related items" subtitle={`Other matters with ${dept.short}`}>
              <ul className="divide-y divide-bd">
                {related.map((x) => (
                  <li key={x.id} className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0">
                    <Link
                      href={`/actions/${x.id}`}
                      className="text-xs font-semibold text-primary-600 hover:underline line-clamp-2"
                    >
                      {x.id} · {x.title}
                    </Link>
                    <span className="text-[11px] text-t3">{x.meeting}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="Reminder history">
            <ul className="mb-3 divide-y divide-bd">
              {(sample?.reminders ?? []).map(([c, t, st], i) => (
                <li key={i} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                  <div className="flex flex-col">
                    <Channel name={c} />
                    <span className="text-[11px] text-t3">{t}</span>
                  </div>
                  <DeliveryStatus status={st} />
                </li>
              ))}
            </ul>
            <Button
              size="s"
              variant="ghost"
              icon={Bell}
              onClick={async () =>
                (await run(() => api("POST", "/messages/remind", { actionPoints: [ap.id] }))) &&
                toast(`Reminder sent to ${ap.officer.name}`)
              }
            >
              Send reminder now
            </Button>
          </Card>
        </aside>
      </div>

      {/* Drawers & Modals */}
      <Drawer
        open={panel === "status"}
        onClose={() => setPanel(null)}
        title="Update status"
        subtitle={ap.id}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPanel(null)}>
              Cancel
            </Button>
            <Button
              disabled={remark.trim().length < 5}
              onClick={async () => {
                if (!(await change({ action: "status", status: newStatus, remark: remark.trim() }))) return;
                setPanel(null);
                setRemark("");
                toast(newStatus === "Completed" ? "Sent for verification" : "Status updated");
              }}
            >
              Save update
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Select
            label="New status"
            options={["In Progress", "Completed", "No Further Action Required"]}
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as ActionStatus)}
          />
          <Textarea
            label="Remarks"
            required
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            placeholder="What has been done, with numbers"
            helper="Completed requires proof; it will be verified before closing."
          />
        </div>
      </Drawer>

      <Drawer
        open={panel === "extension"}
        onClose={() => setPanel(null)}
        title="Request extension"
        subtitle={`${ap.id} · current deadline ${ap.deadline}`}
        footer={
          <Button
            icon={CalendarPlus}
            onClick={async () => {
              if (
                !(await run(() =>
                  api("POST", "/extensions", {
                    actionPoint: ap.id,
                    requested: toDmy(ext.date),
                    reason: ext.reason,
                    explanation: ext.explanation,
                  }),
                ))
              )
                return;
              setPanel(null);
              toast("Extension request sent to the Chair for approval");
            }}
          >
            Submit request
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <Input label="Current deadline" defaultValue={ap.deadline} disabled />
          <Input
            label="Requested new deadline"
            required
            type="date"
            value={ext.date}
            onChange={(e) => setExt({ ...ext, date: e.target.value })}
          />
          <Select
            label="Reason"
            required
            options={[
              "Waiting on another department",
              "Fund release pending",
              "Court stay / litigation",
              "Field work in progress",
              "Other",
            ]}
            value={ext.reason}
            onChange={(e) => setExt({ ...ext, reason: e.target.value })}
          />
          <Textarea
            label="Explanation"
            value={ext.explanation}
            onChange={(e) => setExt({ ...ext, explanation: e.target.value })}
          />
          {earlier >= 2 && (
            <Alert tone="warning" title={`This item already has ${earlier} extensions`}>
              A further extension is flagged to the Chair.
            </Alert>
          )}
        </div>
      </Drawer>

      <Modal
        open={ask !== null}
        onClose={() => setAsk(null)}
        size="s"
        title={
          ask === "close"
            ? "Verify and close?"
            : ask === "reopen"
              ? "Reopen this action point?"
              : "Escalate to the next level?"
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setAsk(null)}>
              Cancel
            </Button>
            <Button
              variant={ask === "close" ? "primary" : "danger"}
              disabled={ask === "close" && ap.stage !== "Completed Pending Verification"}
              onClick={async () => {
                const done = ask && (await change({ action: ask }));
                setAsk(null);
                if (!done) return;
                if (ask === "close") toast("Closed");
                else if (ask === "reopen") toast("Reopened", "info");
                else toast("Escalated", "warning");
              }}
            >
              {ask === "close" ? "Verify & close" : ask === "reopen" ? "Reopen" : "Escalate"}
            </Button>
          </>
        }
      >
        {ask === "close" && ap.stage !== "Completed Pending Verification" ? (
          <Alert tone="warning" title="Not ready to close">
            The officer must mark this Completed with proof first. It then waits here for verification.
          </Alert>
        ) : (
          <p className="text-sm text-t1">This is recorded in the audit trail with your name and the time.</p>
        )}
      </Modal>
    </div>
  );
}
