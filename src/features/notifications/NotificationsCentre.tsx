"use client";

import { useChange, usePortal } from "@/providers/PortalProvider";
import { api } from "@/lib/apiClient";
import type { Notification as PortalNotification } from "@/types/portal";
import { useMemo, useState } from "react";
import { BellOff, CheckCheck, CheckCircle2, Mic, Play, RotateCw, Send, Sparkles } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, EmptyState, PageHeader } from "@/components/ui/Card";
import { DeptTag } from "@/components/ui/Chips";
import { Channel, DeliveryStatus } from "@/components/ui/Extras";
import { Tabs } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";

type Ch = PortalNotification["channel"];

export default function NotificationsCentre({ onlyDept }: { onlyDept?: string }) {
  const { demo, departments, notes: seed, actionPoints, content, deptById } = usePortal();
  const thread = content.whatsappThread;
  const threadPoint = actionPoints.find((a) => a.id === thread?.actionPoint);
  const run = useChange();
  const toast = useToast();
  const [tab, setTab] = useState<"All" | Ch>("All");
  const notes = useMemo(() => seed.filter((n) => !onlyDept || n.dept === onlyDept), [seed, onlyDept]);
  const [dept, setDept] = useState("All departments");
  const [meeting, setMeeting] = useState("All meetings");
  const [status, setStatus] = useState("Any delivery status");
  const [convo, setConvo] = useState(0);

  const list = useMemo(
    () =>
      notes.filter(
        (n) =>
          (tab === "All" || n.channel === tab) &&
          (dept === "All departments" || deptById(n.dept).short === dept) &&
          (meeting === "All meetings" || n.meeting === meeting) &&
          (status === "Any delivery status" || n.status === status),
      ),
    [notes, tab, dept, meeting, status, deptById],
  );

  const groups = (["Today", "Yesterday", "Earlier"] as const)
    .map((d) => ({ d, items: list.filter((n) => n.day === d) }))
    .filter((g) => g.items.length);
  const counts = (c: Ch) => notes.filter((n) => n.channel === c).length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Notifications"
        description="Every reminder, assignment and escalation."
        actions={
          <Button
            variant="secondary"
            icon={CheckCheck}
            onClick={async () =>
              (await run(() => api("POST", "/notifications/read"))) && toast("All marked as read")
            }
          >
            Mark all as read
          </Button>
        }
      />

      <Tabs
        tabs={[
          { id: "All", label: "All", count: notes.filter((n) => n.unread).length },
          ...(["WhatsApp", "SMS", "Portal", "Email", "IVR"] as Ch[]).map((c) => ({
            id: c,
            label: c,
            count: counts(c),
          })),
        ]}
        value={tab}
        onChange={setTab}
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Department"
          value={dept}
          onChange={(e) => setDept(e.target.value)}
          className="h-9 rounded-lg border border-bd-strong bg-surface px-3 text-xs font-medium text-t1 cursor-pointer"
        >
          {["All departments", ...departments.filter((d) => seed.some((n) => n.dept === d.id)).map((d) => d.short)].map(
            (o) => (
              <option key={o}>{o}</option>
            ),
          )}
        </select>
        <select
          aria-label="Meeting"
          value={meeting}
          onChange={(e) => setMeeting(e.target.value)}
          className="h-9 rounded-lg border border-bd-strong bg-surface px-3 text-xs font-medium text-t1 cursor-pointer"
        >
          {["All meetings", ...Array.from(new Set(seed.map((n) => n.meeting)))].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <select
          aria-label="Delivery status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-9 rounded-lg border border-bd-strong bg-surface px-3 text-xs font-medium text-t1 cursor-pointer"
        >
          {["Any delivery status", "Sent", "Delivered", "Read", "Failed"].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </div>

      <div className={`grid grid-cols-1 gap-6 ${demo && thread && threadPoint ? "lg:grid-cols-12" : ""}`}>
        <div className={demo && thread && threadPoint ? "lg:col-span-8" : ""}>
          <Card pad={false}>
            {groups.length === 0 ? (
              <EmptyState icon={BellOff} title="No notifications" text="Nothing matches these filters." />
            ) : (
              groups.map((g) => (
                <section key={g.d}>
                  <h2 className="border-b border-bd bg-subtle/70 px-5 py-2 text-xs font-bold uppercase tracking-wider text-t2">
                    {g.d}
                  </h2>
                  <ul className="divide-y divide-bd">
                    {g.items.map((n) => {
                      const d = deptById(n.dept);
                      return (
                        <li
                          key={n.id}
                          onClick={() => n.unread && run(() => api("POST", `/notifications/${n.id}/read`))}
                          className={`flex items-start gap-3.5 px-5 py-4 transition-colors ${n.unread ? "bg-primary-50/40 cursor-pointer hover:bg-primary-50/70" : "hover:bg-subtle/50"
                            } ${n.escalation ? "border-l-4 border-l-st-escalated" : ""}`}
                        >
                          <div className="mt-0.5 shrink-0">
                            <Channel name={n.channel} />
                          </div>
                          <div className="flex min-w-0 flex-1 flex-col gap-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-t1">{n.title}</span>
                              <span className="text-xs text-t3">{n.time}</span>
                            </div>
                            <p className="text-sm text-t2">{n.body}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
                              <DeptTag name={d.short} color={d.color} />
                              <span className="text-t2">Meeting {n.meeting}</span>
                              <DeliveryStatus status={n.status} />
                              {n.status === "Failed" && (
                                <Button
                                  size="s"
                                  variant="secondary"
                                  icon={RotateCw}
                                  onClick={async () =>
                                    (await run(() => api("POST", `/notifications/${n.id}/retry`))) &&
                                    toast("Marked to send again")
                                  }
                                >
                                  Retry
                                </Button>
                              )}
                            </div>
                          </div>
                          {n.unread && (
                            <span
                              className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-primary-600"
                              role="img"
                              aria-label="Unread"
                            />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))
            )}
          </Card>
        </div>

        {demo && thread && threadPoint && (
          <div className="lg:col-span-4">
            <Card
              title="Two-way WhatsApp"
              subtitle={`${thread.officer} · ${deptById(thread.dept).short} · ${thread.actionPoint}`}
            >
              <div className="mb-4 overflow-hidden rounded-2xl border border-bd bg-sunken shadow-xs">
                <div className="flex items-center gap-2.5 bg-primary-600 px-4 py-3 text-on-primary">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-on-primary/20 text-xs font-bold">
                    ✓
                  </span>
                  <div className="flex flex-col leading-tight">
                    <strong className="text-xs">Secretariat [State] · TL Portal</strong>
                    <span className="text-[11px] text-on-primary/80">Official business account</span>
                  </div>
                </div>
                <div className="space-y-3 p-4 text-xs">
                  <div className="rounded-xl rounded-tl-sm border border-bd bg-surface p-3 text-t1 shadow-2xs">
                    {`New action point from TL Meeting ${threadPoint.meeting.split(" ")[0]}: “${threadPoint.title}”. Deadline ${threadPoint.deadline}. Reply DONE when completed.`}
                    <span className="mt-1 block text-right text-[10px] text-t3">{thread.sent}</span>
                    <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-bd pt-2 text-center font-semibold text-primary-600">
                      <span>View details</span>
                      <span>Request extension</span>
                    </div>
                  </div>
                  {convo >= 1 && (
                    <div className="ml-auto max-w-[85%] rounded-xl rounded-tr-sm bg-st-completed-bg p-3 text-t1">
                      <span className="inline-flex items-center gap-2">
                        <Play size={13} aria-hidden />
                        <span className="inline-flex items-center gap-0.5" aria-hidden>
                          {Array.from({ length: 18 }, (_, i) => (
                            <i
                              key={i}
                              className="w-0.5 rounded-full bg-st-completed"
                              style={{ height: 4 + ((i * 5) % 12) }}
                            />
                          ))}
                        </span>
                        0:18
                      </span>
                      <span className="mt-1 flex items-center justify-end gap-1 text-[10px] text-t2">
                        {thread.replied} <CheckCheck size={12} aria-hidden />
                      </span>
                    </div>
                  )}
                  {convo >= 1 && (
                    <div className="rounded-xl border border-ai-border bg-ai-bg/50 p-3 text-t1">
                      <span className="mb-1 inline-flex items-center gap-1 text-[11px] font-semibold text-ai-text">
                        <Sparkles size={11} aria-hidden /> Transcribed voice note
                      </span>
                      <p>{thread.reply}</p>
                    </div>
                  )}
                  {convo >= 2 && (
                    <div className="rounded-xl rounded-tl-sm border border-bd bg-surface p-3 text-t1">
                      Message received. This is <strong>not yet an official change</strong>: {thread.actionPoint} stays{" "}
                      {threadPoint.status} until you submit it on the portal and the TL Section verifies it.
                      <span className="mt-1 block text-right text-[10px] text-t3">{thread.replied}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {convo === 0 && (
                  <Button icon={Mic} onClick={() => setConvo(1)}>
                    Simulate officer voice reply
                  </Button>
                )}
                {convo === 1 && (
                  <Button
                    icon={Send}
                    onClick={() => {
                      setConvo(2);
                      toast(`${thread.actionPoint} status updated from WhatsApp reply`);
                    }}
                  >
                    Apply update
                  </Button>
                )}
                {convo === 2 && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-st-completed">
                    <CheckCircle2 size={16} aria-hidden /> Action point updated from WhatsApp
                  </span>
                )}
                {convo > 0 && (
                  <Button variant="ghost" onClick={() => setConvo(0)}>
                    Reset
                  </Button>
                )}
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
