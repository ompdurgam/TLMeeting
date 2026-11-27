"use client";

import Attachments from "@/components/records/Attachments";
import { useChange, usePortal } from "@/providers/PortalProvider";
import { api } from "@/lib/apiClient";
import { clockTime } from "@/lib/dates";
import type { DepartmentItem } from "@/types/portal";
import { useEffect, useState } from "react";
import { CalendarPlus, CheckCircle2, ChevronDown, Lock, Quote, Save, Send } from "@/components/icons";
import Button from "@/components/ui/Button";
import { PageHeader, Progress } from "@/components/ui/Card";
import { Countdown, DaysBadge, StatusChip } from "@/components/ui/Chips";
import { Input, Select, Textarea } from "@/components/ui/Form";
import { Alert, Modal } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";
import type { ActionStatus } from "@/types/domain";

type ItemState = {
  status: ActionStatus;
  remark: string;
  fileNo: string;
  updated: boolean;
};

const statuses: ActionStatus[] = ["Not Started", "In Progress", "Completed", "No Further Action Required"];

export default function UpdateSubmission() {
  const toast = useToast();
  const { next, departmentItems: items, drafts, dept, deptById, today, cutoffIn } = usePortal();
  const run = useChange();
  const [closed, setClosed] = useState(false);
  const [open, setOpen] = useState<string | null>(items.find((i) => !i.updated)?.id ?? null);
  const [confirm, setConfirm] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [state, setState] = useState<Record<string, ItemState>>(() =>
    Object.fromEntries(
      items.map((i) => [
        i.id,
        {
          status: statuses.includes(i.status) ? i.status : "In Progress",
          remark: i.remark ?? "",
          fileNo: i.fileNo,
          updated: i.updated,
        },
      ]),
    ),
  );

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("state") === "closed") setClosed(true);
  }, []);

  useEffect(() => {
    setState((st) => {
      const merged = { ...st };
      for (const it of items) {
        if (it.updated && merged[it.id]) {
          merged[it.id] = { ...merged[it.id], updated: true, remark: it.remark || merged[it.id].remark };
        }
      }
      for (const [id, d] of Object.entries(drafts)) {
        if (merged[id]) merged[id] = { ...merged[id], status: d.status, remark: d.remark };
      }
      return merged;
    });
  }, [items, drafts]);

  const done = Object.values(state).filter((x) => x.updated).length;
  const patch = (id: string, p: Partial<ItemState>) => setState((st) => ({ ...st, [id]: { ...st[id], ...p } }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[{ label: "My TL Tasks", href: "/dept" }, { label: "Submit ATR" }]}
        title="Submit ATR Status Updates"
        description={`TL Meeting #${next.no} · ${next.day}, ${next.date}, ${next.time} · ${deptById(dept ?? "").name}`}
        status={
          closed ? (
            <StatusChip status="No Further Action Required" />
          ) : (
            <Countdown label={cutoffIn ? `Cut-off in ${cutoffIn}` : "Cut-off passed"} urgent />
          )
        }
      />

      {closed && (
        <Alert tone="error" title="Submission closed – contact TL Section">
          The cut-off ({next.cutoff}) has passed. Your updates are read-only. Call the TL Section on 0XXX-2XXXXXX for
          late changes.
        </Alert>
      )}
      {submitted && !closed && (
        <Alert tone="success" title="Updates submitted to the TL Section">
          {`Submitted on ${today.date} at ${clockTime()}.`} You can still edit until the cut-off; changes are recorded.
        </Alert>
      )}

      {/* Sticky Progress & Submit Bar */}
      <div className="sticky top-18 z-20 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-bd bg-surface/95 p-4 shadow-sm backdrop-blur">
        <div className="flex min-w-60 flex-1 flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-t1">
              <strong className="tabular-nums">{done}</strong> of {items.length} items updated
            </span>
            <span className="text-t2">Cut-off {next.cutoff}</span>
          </div>
          <Progress
            value={done}
            max={items.length}
            tone={done === items.length ? "completed" : "accent"}
            label="Items updated"
          />
        </div>
        <Button icon={Send} size="l" disabled={closed} onClick={() => setConfirm(true)}>
          Submit all updates
        </Button>
      </div>

      {/* Accordion Items */}
      <div className="flex flex-col gap-3">
        {items.map((item) => (
          <AccordionItem
            key={item.id}
            item={item}
            st={state[item.id]}
            open={open === item.id}
            readOnly={closed}
            onToggle={() => setOpen(open === item.id ? null : item.id)}
            onPatch={(p) => patch(item.id, p)}
            onDraft={async () => {
              if (
                await run(() =>
                  api("PUT", `/department-items/${item.id}`, {
                    mode: "draft",
                    status: state[item.id].status,
                    remark: state[item.id].remark,
                  }),
                )
              ) {
                toast(`Draft saved for ${item.id}`, "info");
              }
            }}
            onSave={async () => {
              if (
                !(await run(() =>
                  api("PUT", `/department-items/${item.id}`, {
                    mode: "save",
                    status: state[item.id].status,
                    remark: state[item.id].remark,
                  }),
                ))
              )
                return;
              patch(item.id, { updated: true });
              toast(`Update saved for ${item.id}`);
              setOpen(items.find((x) => x.id !== item.id && !state[x.id].updated)?.id ?? null);
            }}
          />
        ))}
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Submit all updates?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Keep editing
            </Button>
            <Button
              icon={Send}
              onClick={async () => {
                setConfirm(false);
                const ready = Object.entries(state).filter(([, x]) => x.updated);
                if (
                  !(await run(() =>
                    api("POST", "/department-items/submit", {
                      via: "Portal",
                      items: ready.map(([id, x]) => ({ id, status: x.status, remark: x.remark })),
                    }),
                  ))
                )
                  return;
                setSubmitted(true);
                toast("Updates submitted. The TL Section and Chair can now see them.");
              }}
            >
              Submit {done} updates
            </Button>
          </>
        }
      >
        <p className="text-sm text-t1">
          You have updated <strong>{done}</strong> of {items.length} items.{" "}
          {items.length - done > 0 && (
            <span className="font-semibold text-st-due">
              {items.length - done} items have no update and will show as “Not updated” in the meeting.
            </span>
          )}
        </p>
        <p className="text-xs text-t2">
          I confirm the remarks reflect current progress and the evidence is accurate. Changes after submission are
          recorded in the audit log.
        </p>
      </Modal>
    </div>
  );
}

function AccordionItem({
  item,
  st,
  open,
  readOnly,
  onToggle,
  onPatch,
  onDraft,
  onSave,
}: {
  item: DepartmentItem;
  st: ItemState;
  open: boolean;
  readOnly: boolean;
  onToggle: () => void;
  onPatch: (p: Partial<ItemState>) => void;
  onDraft: () => void;
  onSave: () => void;
}) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border transition-all ${
        open ? "border-primary-500/60 bg-surface shadow-sm" : "border-bd bg-surface shadow-2xs"
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`body-${item.id}`}
        className="flex w-full items-center gap-3.5 px-5 py-4 text-left hover:bg-subtle/50 transition-colors cursor-pointer"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-xs font-bold text-primary-700 tabular-nums">
          {item.agendaNo}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-sm font-semibold text-t1">{item.title}</span>
          <span className="flex flex-wrap items-center gap-2 text-xs text-t2">
            <span className="font-mono">{item.id}</span>
            <span>· Deadline {item.deadline}</span>
            <DaysBadge days={item.daysLeft} />
          </span>
        </div>
        {st.updated ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-st-completed-bg px-2.5 py-1 text-xs font-semibold text-st-completed">
            <CheckCircle2 size={14} aria-hidden /> Updated
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center rounded-full bg-st-due-bg px-2.5 py-1 text-xs font-semibold text-st-due">
            Not updated
          </span>
        )}
        <ChevronDown
          size={18}
          className={`shrink-0 text-t3 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <div id={`body-${item.id}`} className="flex flex-col gap-5 border-t border-bd bg-subtle/25 p-5">
          <div className="flex items-start gap-3 rounded-xl border border-primary-100 bg-primary-50/50 p-4">
            <Quote size={18} className="mt-0.5 shrink-0 text-primary-600" aria-hidden />
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-t1">{item.instruction}</p>
              <span className="text-xs text-t2">Chair’s instruction · Meeting {item.source}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Current status"
              required
              options={statuses}
              value={st.status}
              disabled={readOnly}
              onChange={(e) => onPatch({ status: e.target.value as ActionStatus })}
            />
            <Input
              label="Linked e-Office file no."
              value={st.fileNo}
              disabled={readOnly}
              onChange={(e) => onPatch({ fileNo: e.target.value })}
            />
          </div>

          <Textarea
            label="Action taken"
            required
            maxLength={1000}
            helper="Write in English or Hindi."
            value={st.remark}
            disabled={readOnly}
            onChange={(e) => onPatch({ remark: e.target.value })}
            placeholder="Describe what has been done since the last meeting, with numbers."
          />

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-t1">Evidence</span>
            <Attachments actionPoint={item.id} readOnly={readOnly} camera />
          </div>

          {!readOnly && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-bd pt-4">
              <button
                type="button"
                onClick={() => window.location.assign("/extensions")}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:underline cursor-pointer"
              >
                <CalendarPlus size={15} aria-hidden /> Need more time? Request extension
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <Button variant="ghost" onClick={() => onPatch({ remark: item.remark ?? "" })}>
                  Reset
                </Button>
                <Button variant="secondary" icon={Save} disabled={!st.remark.trim()} onClick={onDraft}>
                  Save draft
                </Button>
                <Button disabled={!st.remark.trim()} onClick={onSave}>
                  Submit update
                </Button>
              </div>
            </div>
          )}

          {readOnly && (
            <p className="inline-flex items-center gap-1.5 text-xs text-t3">
              <Lock size={12} aria-hidden /> Read-only after cut-off
            </p>
          )}
        </div>
      )}
    </section>
  );
}
