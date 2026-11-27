"use client";

import { useChange, usePortal } from "@/providers/PortalProvider";
import { api } from "@/lib/apiClient";
import { addDays, toDmy, toIso } from "@/lib/dates";
import type { Role } from "@/types/domain";
import type { ExtensionRequest } from "@/types/portal";
import Link from "@/components/ui/AppLink";
import { useState } from "react";
import { AlertTriangle, CalendarClock, CalendarPlus, Check, Save, X } from "@/components/icons";
import Button, { IconButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { DeptTag, StatusChip } from "@/components/ui/Chips";
import { Channel, WhatsAppPreview } from "@/components/ui/Extras";
import { Input, Select, Textarea } from "@/components/ui/Form";
import { Drawer, Modal, Tabs } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";

const levels = [
  { name: "Officer", when: 0, channels: ["WhatsApp", "SMS", "Portal"] },
  { name: "HoD", when: 3, channels: ["WhatsApp", "SMS", "Email"] },
  { name: "Secretary", when: 7, channels: ["WhatsApp", "Email", "IVR"] },
  { name: "Chair", when: 15, channels: ["Email", "Portal"] },
];

export default function ExtensionsView({ role, onlyDept }: { role: Role; onlyDept?: string }) {
  const { office, extensions: reqs, escalationRules: saved, departmentItems, isState, today, deptById, demo } = usePortal();
  const run = useChange();
  const toast = useToast();
  const [tab, setTab] = useState<"approvals" | "rules">("approvals");
  const [formOpen, setFormOpen] = useState(false);
  const [newDate, setNewDate] = useState(toIso(addDays(today.date, 20)));
  const [changeFor, setChangeFor] = useState<ExtensionRequest | null>(null);
  const [rules, setRules] = useState(() => saved ?? levels.map((l, i) => ({ ...l, name: office.ladder[i] })));
  const [preview, setPreview] = useState(1);

  const askable = departmentItems.filter(
    (x) => x.status !== "Completed" && !reqs.some((r) => r.ap === x.id && r.state === "Pending"),
  );
  const [form, setForm] = useState({
    ap: "",
    date: toIso(addDays(today.date, 22)),
    reason: "Field work in progress",
    explanation: "",
  });
  const chosen = askable.find((x) => x.id === form.ap) ?? askable[0];

  const decide = async (id: string, state: "Approved" | "Rejected", msg: string, deadline?: string) => {
    if (await run(() => api("PATCH", `/extensions/${id}`, { state, deadline }))) {
      toast(msg, state === "Rejected" ? "warning" : "success");
    }
  };

  const request = async () => {
    if (!chosen) return;
    if (
      !(await run(() =>
        api("POST", "/extensions", {
          actionPoint: chosen.id,
          requested: toDmy(form.date),
          reason: form.reason,
          explanation: form.explanation,
        }),
      ))
    )
      return;
    setFormOpen(false);
    toast("Extension request submitted to the Chair");
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={onlyDept ? "My Extension Requests" : "Extensions & Escalation"}
        description={
          onlyDept
            ? "Time-limit extension requests from your department and their status."
            : "Approve deadline extensions and configure how overdue TL items escalate."
        }
        actions={
          askable.length > 0 && (
            <Button icon={CalendarPlus} onClick={() => setFormOpen(true)}>
              New extension request
            </Button>
          )
        }
      />

      {!onlyDept && (
        <Tabs
          tabs={[
            { id: "approvals", label: "Approval list", count: reqs.filter((r) => r.state === "Pending").length },
            { id: "rules", label: "Escalation rules (Admin)" },
          ]}
          value={tab}
          onChange={setTab}
        />
      )}

      {tab === "approvals" ? (
        <Card
          pad={false}
          title="Pending and recent requests"
          subtitle="Requests with 2 or more previous extensions are flagged."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-t2">
                <tr>
                  <th className="px-4 py-3">Request</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Deadline change</th>
                  <th className="px-4 py-3 text-right">Days</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">History</th>
                  <th className="px-4 py-3 text-right">{onlyDept ? "Status" : "Decision"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bd">
                {reqs.map((r) => {
                  const d = deptById(r.dept);
                  const flagged = r.previous >= 2 && r.state === "Pending";
                  return (
                    <tr
                      key={r.id}
                      className={`transition-colors ${
                        flagged ? "bg-st-due-bg/35 hover:bg-st-due-bg/55" : "hover:bg-subtle/60"
                      }`}
                    >
                      <td className="px-4 py-3 min-w-56">
                        <Link href={`/actions/${r.ap}`} className="group flex flex-col gap-0.5">
                          <span className="font-mono text-[11px] text-t3">
                            {r.id} · {r.ap}
                          </span>
                          <span className="font-medium text-t1 group-hover:text-primary-600">{r.title}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <DeptTag name={d.short} color={d.color} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        <span className="text-t2">{r.current}</span> →{" "}
                        <strong className="text-t1">{r.requested}</strong>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <strong className={r.days > 30 ? "text-st-overdue" : "text-t1"}>+{r.days}</strong>
                      </td>
                      <td className="px-4 py-3 text-t2 min-w-44">{r.reason}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {r.previous >= 2 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-st-due-bg px-2.5 py-0.5 text-xs font-semibold text-st-due">
                            <AlertTriangle size={12} aria-hidden /> {r.previous} previous
                          </span>
                        ) : (
                          <span className="text-xs text-t2">
                            {r.previous === 0 ? "First request" : "1 previous"}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {r.state === "Pending" && role !== "chair" ? (
                          <StatusChip status="Extension Requested" size="s" />
                        ) : r.state === "Pending" ? (
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="s"
                              icon={Check}
                              onClick={() =>
                                decide(r.id, "Approved", `Extension approved for ${r.ap} · officer notified`)
                              }
                            >
                              Approve
                            </Button>
                            <IconButton
                              icon={CalendarClock}
                              label="Approve a different date"
                              size={32}
                              onClick={() => setChangeFor(r)}
                            />
                            <IconButton
                              icon={X}
                              label="Reject"
                              size={32}
                              onClick={() => decide(r.id, "Rejected", `Extension rejected for ${r.ap}`)}
                            />
                          </div>
                        ) : r.state === "Rejected" ? (
                          <span className="text-xs font-semibold text-st-overdue">Rejected</span>
                        ) : (
                          <StatusChip status="Extension Approved" size="s" />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Card
              title="Escalation ladder"
              subtitle="When an action point passes its deadline, each level is notified in turn."
              actions={
                <Button
                  size="s"
                  icon={Save}
                  onClick={async () =>
                    (await run(() => api("PUT", "/escalation-rules", { rules }))) &&
                    toast("Escalation rules saved")
                  }
                >
                  Save rules
                </Button>
              }
            >
              <ol className="space-y-3">
                {rules.map((l, i) => {
                  const active = preview === i;
                  return (
                    <li
                      key={l.name}
                      onClick={() => setPreview(i)}
                      className={`flex items-start gap-3.5 rounded-xl border p-4 cursor-pointer transition-all ${
                        active ? "border-primary-600 bg-primary-50/50 shadow-2xs" : "border-bd bg-surface hover:bg-subtle/60"
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          active ? "bg-primary-600 text-on-primary" : "bg-sunken text-t2"
                        }`}
                      >
                        L{i + 1}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <span className="text-sm font-semibold text-t1">{l.name}</span>
                        <label className="flex items-center gap-2 text-xs text-t2">
                          {i === 0 ? (
                            "At deadline"
                          ) : (
                            <>
                              Deadline +
                              <input
                                type="number"
                                min={1}
                                value={l.when}
                                aria-label={`Days after deadline for ${l.name}`}
                                onChange={(e) =>
                                  setRules(
                                    rules.map((r, j) => (j === i ? { ...r, when: Number(e.target.value) } : r)),
                                  )
                                }
                                className="w-16 rounded-md border border-bd-strong bg-surface px-2 py-1 text-xs font-semibold text-t1"
                              />
                              days
                            </>
                          )}
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {["WhatsApp", "SMS", "Email", "IVR", "Portal"].map((c) => {
                            const on = l.channels.includes(c);
                            return (
                              <button
                                key={c}
                                type="button"
                                aria-pressed={on}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setRules(
                                    rules.map((r, j) =>
                                      j === i
                                        ? {
                                            ...r,
                                            channels: on ? r.channels.filter((x) => x !== c) : [...r.channels, c],
                                          }
                                        : r,
                                    ),
                                  );
                                }}
                                className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                                  on
                                    ? "border-primary-600 bg-primary-50 font-semibold text-primary-700"
                                    : "border-bd bg-surface text-t2 hover:bg-sunken"
                                }`}
                              >
                                <Channel name={c} />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </Card>
          </div>

          <div className="lg:col-span-5">
            <Card
              title={`Message preview · Level ${preview + 1}`}
              subtitle={`Sent to ${rules[preview].name} via ${rules[preview].channels.join(", ")}`}
            >
              <WhatsAppPreview
                title={isState ? "Secretariat [State] · TL Portal" : office.org}
                text={`Escalation Level ${preview + 1}: Action point ${reqs[0]?.ap ?? ""} is ${
                  preview === 0 ? "due today" : `${rules[preview].when} days overdue`
                }. ${preview > 0 ? `Copied to ${rules[preview].name}. ` : ""}Please update immediately.`}
                buttons={["Update now", "Request extension"]}
              />
            </Card>
          </div>
        </div>
      )}

      <Drawer
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Request extension"
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button icon={CalendarPlus} onClick={request}>
              Submit
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Select
            label="Action point"
            required
            options={askable.map((x) => `${x.id} · ${x.title}`)}
            value={chosen ? `${chosen.id} · ${chosen.title}` : ""}
            onChange={(e) => setForm({ ...form, ap: e.target.value.split(" · ")[0] })}
          />
          <Input label="Current deadline" value={chosen?.deadline ?? ""} readOnly disabled />
          <Input
            label="Requested new deadline"
            required
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
          <Select
            label="Reason"
            required
            options={[
              "Field work in progress",
              "Waiting on another department",
              "Fund release pending",
              "Court stay / litigation",
              "Other",
            ]}
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
          />
          <Textarea
            label="Explanation"
            value={form.explanation}
            onChange={(e) => setForm({ ...form, explanation: e.target.value })}
          />
        </div>
      </Drawer>

      <Modal
        open={!!changeFor}
        onClose={() => setChangeFor(null)}
        title="Approve with a different date"
        size="s"
        footer={
          <Button
            icon={Check}
            onClick={() => {
              if (changeFor) {
                decide(
                  changeFor.id,
                  "Approved",
                  `Approved ${changeFor.ap} until ${newDate.split("-").reverse().join("-")}`,
                  newDate.split("-").reverse().join("-"),
                );
              }
              setChangeFor(null);
            }}
          >
            Approve
          </Button>
        }
      >
        <p className="text-sm text-t2">
          {changeFor?.ap} · requested {changeFor?.requested}
        </p>
        <Input
          label="Approved deadline"
          type="date"
          min={toIso(today.date)}
          value={newDate}
          onChange={(e) => setNewDate(e.target.value)}
        />
        {demo && <Textarea label="Note to officer" defaultValue="No further extension without Chair review." />}
      </Modal>
    </div>
  );
}
