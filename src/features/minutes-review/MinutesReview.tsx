"use client";

import { useChange, usePortal } from "@/providers/PortalProvider";
import { api } from "@/lib/apiClient";
import { clockTime } from "@/lib/dates";
import type { DraftParagraph, DraftRow, PlanSuggestion } from "@/types/portal";
import { usePrefs } from "@/providers/PreferencesProvider";
import { useEffect, useRef, useCallback, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  Sparkles,
  X,
} from "@/components/icons";
import Button from "@/components/ui/Button";
import { Avatar, PageHeader, Progress } from "@/components/ui/Card";
import { AiBadge, ConfidenceMeter, MeetingStatusChip } from "@/components/ui/Chips";
import { Toggle } from "@/components/ui/Form";
import { Alert, Modal, Tabs } from "@/components/ui/Overlay";
import { AudioPlayer, toSec } from "@/components/ui/Flow";
import { useToast } from "@/providers/ToastProvider";
import { useHindi } from "@/hooks/useHindi";
import type { Priority } from "@/types/domain";
import MeetingCompletionReport from "@/features/reports/MeetingCompletionReport";

const newId = (all: { id: string }[]) =>
  `${Math.max(0, ...all.map((x) => Number(x.id.replace(/\D/g, "")) || 0)) + 1}`;

export default function MinutesReview() {
  const {
    ai,
    demo,
    proceedings,
    office,
    last,
    isState,
    departments,
    lines: source,
    content,
    paras: initialParas,
    rows: initialRows,
  } = usePortal();
  const { chapters } = content;
  const sent = proceedings !== "review";
  const run = useChange();
  const hindi = useHindi();
  const officersFor: Record<string, string[]> = Object.fromEntries(
    departments.map((d) => [d.id, [d.hod, d.nodal].filter(Boolean)]),
  );
  const toast = useToast();
  const [pos, setPos] = useState(toSec("00:34:12"));
  const [redraft, setRedraft] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [q, setQ] = useState("");
  const [speaker, setSpeaker] = useState("All speakers");
  const [paras, setParas] = useState<DraftParagraph[]>(initialParas);
  const [rows, setRows] = useState<DraftRow[]>(initialRows);
  const draftKey = [
    ...initialParas.map((x) => `${x.id}${x.text}`),
    ...initialRows.map((x) => `${x.id}${x.action}`),
  ].join("|");
  const shownKey = useRef(draftKey);
  useEffect(() => {
    if (shownKey.current === draftKey) return;
    shownKey.current = draftKey;
    setParas(initialParas);
    setRows(initialRows);
  }, [draftKey, initialParas, initialRows]);

  const prefs = usePrefs();
  const [chosen, setLang] = useState<"en" | "state" | "bi" | null>(null);
  const lang = chosen ?? (prefs.lang === "hi" ? "state" : "en");
  const [onlyUnverified, setOnlyUnverified] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"draft" | "report">("draft");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("report") === "1") setViewMode("report");
  }, []);
  const seek = useCallback((n: number) => setPos(n), []);

  const total = paras.length + rows.length;
  const verified = paras.filter((p) => p.state !== "pending").length + rows.filter((r) => r.verified).length;
  const incomplete = rows.filter((r) => r.action.trim()).filter((r) => !r.dept || !r.officer || !r.deadline);

  const speakers = ["All speakers", ...Array.from(new Set(source.map((x) => x.who)))];
  const lines = source.filter(
    (l) => (speaker === "All speakers" || l.who === speaker) && l.text.toLowerCase().includes(q.toLowerCase()),
  );
  const activeLine = useMemo(() => [...source].reverse().find((l) => toSec(l.t) <= pos)?.t, [pos, source]);

  const patchRow = (id: string, p: Partial<DraftRow>) =>
    setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const patchPara = (id: string, p: Partial<DraftParagraph>) =>
    setParas((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));

  const draft = () => ({
    paragraphs: paras.map(({ id, section, text, state }) => ({ id, section, text, state })),
    rows: rows
      .filter((r) => r.action.trim())
      .map(({ id, action, dept, officer, deadline, priority, verified, ts, confidence }) => ({
        id,
        action,
        dept,
        officer,
        deadline,
        priority,
        verified,
        ts,
        confidence,
      })),
  });

  const save = async () => {
    if (!(await run(() => api("PUT", "/proceedings/draft", draft())))) return;
    setSaved(clockTime());
    toast("Draft saved");
  };

  const generate = async () => {
    setDrafting(true);
    const done = await run(() => api<{ paragraphs: number; actions: number }>("POST", "/proceedings/generate"));
    setDrafting(false);
    setRedraft(false);
    if (done)
      toast(`AI drafted ${done.data.paragraphs} paragraphs and ${done.data.actions} action points. Verify each one.`);
  };

  const [suggestions, setSuggestions] = useState<PlanSuggestion[] | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const suggestPlan = async () => {
    setSuggesting(true);
    const done = await run(() =>
      api<{ suggestions: PlanSuggestion[] }>("POST", "/proceedings/suggest", {
        existing: rows.map((r) => r.action.trim()).filter(Boolean),
      }),
    );
    setSuggesting(false);
    if (!done) return;
    setSuggestions(done.data.suggestions);
    if (!done.data.suggestions.length) toast("No missing actions found. The draft covers what was discussed.");
  };
  const addSuggestions = (picked: PlanSuggestion[]) => {
    setRows((all) => {
      let next = all;
      for (const s of picked)
        next = [...next, { action: s.action, dept: s.dept, officer: s.officer, deadline: s.deadline, priority: s.priority, confidence: s.confidence, ts: s.ts, id: newId(next), verified: false }];
      return next;
    });
    setSuggestions((list) => list?.filter((x) => !picked.includes(x)) ?? null);
    toast(`${picked.length} suggested action${picked.length === 1 ? "" : "s"} added. Verify each one.`);
  };

  const send = () => {
    setShowErrors(true);
    if (incomplete.length) {
      toast(`${incomplete.length} action points need a department, officer and deadline`, "error");
      document.getElementById("ap-table")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setConfirm(true);
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        crumbs={[{ label: `Meeting #${last.no}`, href: `/meetings/${last.id}` }, { label: "AI Review" }]}
        title={`Review draft proceedings · #${last.no}`}
        status={<MeetingStatusChip status={last.status} />}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>{`${last.date} · Reviewer: ${office.section.officer}`}</span>
            {saved && <span className="text-xs text-t3">{`· Last saved ${saved}`}</span>}
          </span>
        }
        actions={
          <>
            {ai && !sent && (
              <Button variant="ai" icon={Sparkles} onClick={() => setRedraft(true)}>
                Draft with AI
              </Button>
            )}
            <Button variant="secondary" icon={Save} disabled={sent} onClick={save}>
              Save draft
            </Button>
            <Button icon={Send} disabled={sent} onClick={send}>
              Send for Chair Approval
            </Button>
          </>
        }
      />

      {sent && (
        <Alert tone="info" title="Sent to the Chair">
          This draft can no longer be changed here. It opens again if the Chair asks for changes.
        </Alert>
      )}

      {/* Verification Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-bd bg-surface px-4 py-3 shadow-2xs">
        <Tabs
          variant="segmented"
          tabs={[
            { id: "draft", label: "Verify & Edit Draft" },
            { id: "report", label: "Completion Report" },
          ]}
          value={viewMode}
          onChange={setViewMode}
        />
        <div className="flex min-w-60 flex-1 flex-col gap-1.5 max-w-sm">
          <span className="text-xs font-medium text-t2">
            <strong className="text-t1 tabular-nums">{verified}</strong> of {total} items verified
          </span>
          <Progress
            value={verified}
            max={total}
            tone={verified === total ? "completed" : "primary"}
            label="Items verified"
          />
        </div>
        {viewMode === "draft" && (
          <>
            <Tabs
              variant="segmented"
              tabs={[
                { id: "en", label: "English" },
                { id: "state", label: "Hindi" },
                { id: "bi", label: "Bilingual" },
              ]}
              value={lang}
              onChange={setLang}
            />
            <Toggle label="Show only unverified" checked={onlyUnverified} onChange={setOnlyUnverified} />
          </>
        )}
      </div>

      {viewMode === "report" ? (
        <MeetingCompletionReport />
      ) : (
        <>

      {showErrors && incomplete.length > 0 && (
        <Alert tone="error" title="Cannot send for approval yet">
          {incomplete.length} action points are missing a department, officer or deadline. They are highlighted below.
        </Alert>
      )}

      {/* Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Source Audio & Transcript */}
        <section
          aria-label="Source recording and transcript"
          className="flex flex-col gap-3 rounded-2xl border border-bd bg-surface p-4 shadow-xs lg:col-span-5 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)]"
        >
          {demo && <AudioPlayer duration="02:14:08" position={pos} onSeek={seek} chapters={chapters} />}
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative flex flex-1 min-w-44 items-center">
              <Search size={14} className="pointer-events-none absolute left-2.5 text-t3" aria-hidden />
              <input
                placeholder="Search transcript"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Search transcript"
                className="h-9 w-full rounded-lg border border-bd-strong bg-surface pl-8 pr-3 text-xs text-t1 placeholder:text-t3 focus:border-primary-600 focus:outline-none"
              />
            </label>
            <select
              aria-label="Filter by speaker"
              value={speaker}
              onChange={(e) => setSpeaker(e.target.value)}
              className="h-9 rounded-lg border border-bd-strong bg-surface px-2.5 text-xs font-medium text-t1 cursor-pointer"
            >
              {speakers.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto pr-1 max-h-[60vh]">
            {lines.map((l) => {
              const active = activeLine === l.t;
              return (
                <article
                  key={l.t}
                  className={`flex items-start gap-2.5 rounded-xl border p-2.5 transition-colors ${
                    active ? "border-primary-500/50 bg-primary-50/50" : "border-bd/70 bg-subtle/40"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setPos(toSec(l.t))}
                    title="Play from here"
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-sunken px-2 py-1 font-mono text-[11px] font-semibold text-primary-700 hover:bg-primary-100 cursor-pointer"
                  >
                    <Play size={10} aria-hidden /> {l.t}
                  </button>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Avatar name={l.who} size={20} />
                      <span className="text-xs font-semibold text-t1">{l.who}</span>
                      <span className="text-[11px] text-t3">{l.des}</span>
                      {l.agendaNo && (
                        <span className="inline-flex items-center rounded bg-primary-50 px-1.5 py-0.5 text-[10px] font-semibold text-primary-700 border border-primary-200 max-w-full truncate">
                          Agenda #{l.agendaNo}
                          {l.agendaTitle ? ` · ${l.agendaTitle}` : ""}
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-t1">{l.text}</p>
                  </div>
                </article>
              );
            })}
            {lines.length === 0 && <p className="py-4 text-center text-xs text-t2">No lines match.</p>}
          </div>
        </section>

        {/* Right: Draft Proceedings */}
        <section
          aria-label="Draft proceedings"
          className="flex flex-col gap-5 rounded-2xl border border-bd bg-surface p-6 shadow-xs lg:col-span-7"
        >
          <header className="flex flex-col gap-2 border-b border-bd pb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-primary-600">
              {isState ? "Government of [State] · Secretariat · TL Section" : `${office.org} · TL Section`}
            </p>
            <h2 className="text-xl font-bold text-t1">{`Proceedings of the ${office.meetingName} #${last.no}`}</h2>
            <p className="text-xs text-t2">
              {`File No. ${office.code}/MEET/2026/0${last.no} · Held on ${last.date} at ${last.time} · ${last.venue} · Chair: ${office.designation}`}
            </p>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-ai-border bg-ai-bg px-3 py-1 text-xs font-medium text-ai-text">
              <AiBadge compact /> AI-generated draft — not official until approved by the Chair
            </span>
          </header>

          <div>
            <h3 className="text-sm font-bold text-t1">1. Attendance</h3>
            <p className="mt-1 text-sm text-t2">
              {content.attendanceNote?.text ??
                "Officers of all departments attended. The attendance list is at Annexure I."}
            </p>
          </div>

          {paras
            .filter((p) => !onlyUnverified || p.state === "pending")
            .map((p, i) => (
              <div key={p.id} className="space-y-2">
                <h3 className="text-sm font-bold text-t1">
                  {i + 2}. {p.section}
                </h3>
                <div
                  className={`flex flex-col gap-3 rounded-xl border p-4 transition-colors ${
                    p.state === "accepted"
                      ? "border-st-completed/30 bg-st-completed-bg/25"
                      : p.state === "rejected"
                        ? "border-bd bg-sunken/50 opacity-65"
                        : "border-ai-border bg-ai-bg/20"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {p.state === "accepted" ? (
                      <AiBadge verifiedBy={office.section.officer} />
                    ) : (
                      <span className="inline-flex items-center gap-2">
                        <AiBadge compact />
                        {p.confidence === "Low" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-st-due-bg px-2 py-0.5 text-[11px] font-semibold text-st-due">
                            <AlertTriangle size={11} aria-hidden /> Needs check
                          </span>
                        )}
                      </span>
                    )}
                    {p.state === "pending" && <ConfidenceMeter level={p.confidence} />}
                  </div>

                  {p.editing ? (
                    <textarea
                      rows={3}
                      defaultValue={p.text}
                      onBlur={(e) => patchPara(p.id, { text: e.target.value })}
                      aria-label={`Edit ${p.section}`}
                      className="w-full rounded-lg border border-bd-strong bg-surface p-2.5 text-sm text-t1 focus:border-primary-600 focus:outline-none"
                    />
                  ) : (
                    <div className="space-y-1.5 text-sm leading-relaxed">
                      {lang !== "state" && (
                        <p
                          translate="no"
                          lang="en"
                          className={p.state === "rejected" ? "line-through text-t3" : "text-t1"}
                        >
                          {p.text}
                        </p>
                      )}
                      {lang !== "en" && (
                        <p lang="hi" className="text-t2">
                          {p.alt || hindi(p.text)}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {p.state === "pending" ? (
                      <>
                        <Button
                          size="s"
                          icon={Check}
                          onClick={() => patchPara(p.id, { state: "accepted", editing: false })}
                        >
                          {p.editing ? "Save & accept" : "Accept"}
                        </Button>
                        {!p.editing && (
                          <Button
                            size="s"
                            variant="secondary"
                            icon={Pencil}
                            onClick={() => patchPara(p.id, { editing: true })}
                          >
                            Edit
                          </Button>
                        )}
                        <Button
                          size="s"
                          variant="ghost"
                          icon={X}
                          onClick={() => patchPara(p.id, { state: "rejected", editing: false })}
                        >
                          Reject
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="s"
                        variant="ghost"
                        icon={RotateCcw}
                        onClick={() => patchPara(p.id, { state: "pending" })}
                      >
                        Undo
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}

          {!sent && (
            <div>
              <Button
                size="s"
                variant="secondary"
                icon={Plus}
                onClick={() =>
                  setParas((all) => [
                    ...all,
                    {
                      id: newId(all),
                      section: "Other matters",
                      text: "…",
                      alt: "",
                      confidence: "High",
                      state: "pending",
                      editing: true,
                    },
                  ])
                }
              >
                Add paragraph
              </Button>
            </div>
          )}

          {/* Action Points Table */}
          <div className="space-y-3 pt-2">
            <h3 className="text-sm font-bold text-t1" id="ap-table">
              {paras.length + 2}. Department-wise action points
            </h3>
            <div className="overflow-x-auto rounded-xl border border-bd">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-bd bg-subtle text-[11px] font-semibold uppercase text-t2">
                  <tr>
                    <th className="px-2.5 py-2.5">No.</th>
                    <th className="px-2.5 py-2.5">Action</th>
                    <th className="px-2.5 py-2.5">Dept</th>
                    <th className="px-2.5 py-2.5">Officer</th>
                    <th className="px-2.5 py-2.5">Deadline</th>
                    <th className="px-2.5 py-2.5">Priority</th>
                    <th className="px-2.5 py-2.5">AI</th>
                    <th className="px-2.5 py-2.5">Source</th>
                    <th className="px-2.5 py-2.5 text-right">Verify</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bd">
                  {rows
                    .filter((r) => !onlyUnverified || !r.verified)
                    .map((r) => {
                      const err = showErrors && (!r.dept || !r.officer || !r.deadline);
                      return (
                        <tr
                          key={r.id}
                          className={
                            err
                              ? "bg-st-overdue-bg/40"
                              : r.verified
                                ? "bg-st-completed-bg/25"
                                : "hover:bg-subtle/50"
                          }
                        >
                          <td className="px-2.5 py-2.5 font-mono text-t2">{r.id}</td>
                          <td className="px-2.5 py-2.5 min-w-44">
                            {sent || r.ts !== "00:00:00" ? (
                              <p className="text-t1">{r.action}</p>
                            ) : (
                              <textarea
                                rows={2}
                                maxLength={1000}
                                value={r.action}
                                aria-label="Action"
                                onChange={(e) => patchRow(r.id, { action: e.target.value })}
                                className="w-full rounded border border-bd bg-surface p-1.5 text-xs text-t1"
                              />
                            )}
                            {!sent && (
                              <button
                                type="button"
                                onClick={() => setRows((all) => all.filter((x) => x.id !== r.id))}
                                className="mt-1 text-[11px] font-medium text-st-overdue hover:underline cursor-pointer"
                              >
                                Remove
                              </button>
                            )}
                            {r.confidence === "Low" && !r.verified && (
                              <span className="mt-1 inline-flex items-center gap-1 rounded bg-st-due-bg px-1.5 py-0.5 text-[10px] font-semibold text-st-due">
                                <AlertTriangle size={10} aria-hidden /> Needs check
                              </span>
                            )}
                          </td>
                          <td className="px-2.5 py-2.5">
                            <select
                              value={r.dept}
                              aria-label="Department"
                              aria-invalid={showErrors && !r.dept}
                              onChange={(e) =>
                                patchRow(r.id, {
                                  dept: e.target.value,
                                  officer: officersFor[e.target.value]?.[0] ?? "",
                                })
                              }
                              className={`h-8 rounded border px-1.5 text-xs cursor-pointer ${
                                showErrors && !r.dept
                                  ? "border-st-overdue bg-st-overdue-bg/30"
                                  : !r.verified && r.dept
                                    ? "border-ai-border bg-ai-bg/40"
                                    : "border-bd bg-surface"
                              }`}
                            >
                              <option value="">Select…</option>
                              {departments.map((d) => (
                                <option key={d.id} value={d.id}>
                                  {d.short}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2.5 py-2.5">
                            <select
                              value={r.officer}
                              aria-label="Officer"
                              aria-invalid={showErrors && !r.officer}
                              onChange={(e) => patchRow(r.id, { officer: e.target.value })}
                              className={`h-8 rounded border px-1.5 text-xs cursor-pointer ${
                                showErrors && !r.officer
                                  ? "border-st-overdue bg-st-overdue-bg/30"
                                  : "border-bd bg-surface"
                              }`}
                            >
                              <option value="">Select…</option>
                              {(officersFor[r.dept] ?? []).map((o) => (
                                <option key={o}>{o}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2.5 py-2.5">
                            <input
                              type="date"
                              value={r.deadline}
                              aria-label="Deadline"
                              onChange={(e) => patchRow(r.id, { deadline: e.target.value })}
                              className={`h-8 rounded border px-1.5 text-xs ${
                                showErrors && !r.deadline
                                  ? "border-st-overdue bg-st-overdue-bg/30"
                                  : "border-bd bg-surface"
                              }`}
                            />
                          </td>
                          <td className="px-2.5 py-2.5">
                            <select
                              value={r.priority}
                              aria-label="Priority"
                              onChange={(e) => patchRow(r.id, { priority: e.target.value as Priority })}
                              className="h-8 rounded border border-bd bg-surface px-1.5 text-xs cursor-pointer"
                            >
                              {["Normal", "High", "Urgent"].map((x) => (
                                <option key={x}>{x}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2.5 py-2.5 whitespace-nowrap">
                            <ConfidenceMeter level={r.confidence} />
                          </td>
                          <td className="px-2.5 py-2.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setPos(toSec(r.ts))}
                              className="font-mono text-[11px] font-semibold text-primary-600 hover:underline cursor-pointer"
                            >
                              {r.ts} ▶
                            </button>
                          </td>
                          <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              aria-pressed={r.verified}
                              aria-label={r.verified ? "Verified, click to undo" : "Mark verified"}
                              onClick={() => patchRow(r.id, { verified: !r.verified })}
                              className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                                r.verified
                                  ? "border-st-completed bg-st-completed-bg text-st-completed"
                                  : "border-bd-strong bg-surface text-t1 hover:bg-sunken"
                              }`}
                            >
                              <Check size={13} aria-hidden /> {r.verified ? "Verified" : "Verify"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {!sent && (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="s"
                  variant="secondary"
                  icon={Plus}
                  onClick={() =>
                    setRows((all) => [
                      ...all,
                      {
                        id: newId(all),
                        action: "",
                        dept: "",
                        officer: "",
                        deadline: "",
                        priority: "Normal",
                        confidence: "High",
                        ts: "00:00:00",
                        verified: false,
                      },
                    ])
                  }
                >
                  Add action point
                </Button>
                {ai && (
                  <Button size="s" variant="ai" icon={Sparkles} loading={suggesting} onClick={suggestPlan}>
                    Suggest action plan
                  </Button>
                )}
              </div>
            )}

            {!sent && suggestions && suggestions.length > 0 && (
              <section
                aria-label="Suggested action plan"
                className="flex flex-col gap-3 rounded-xl border border-ai-border bg-ai-bg/20 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-t1">
                      <AiBadge compact /> Suggested action plan
                    </span>
                    <span className="text-xs text-t2">
                      Matters raised in the meeting that have no action point yet. The Chair did not give these as
                      instructions: add only what the Chair would agree to.
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button size="s" icon={Plus} onClick={() => addSuggestions(suggestions)}>
                      Add all
                    </Button>
                    <Button size="s" variant="ghost" icon={X} onClick={() => setSuggestions(null)}>
                      Dismiss all
                    </Button>
                  </div>
                </div>
                <ol className="flex flex-col gap-2">
                  {suggestions.map((s) => (
                    <li
                      key={`${s.ts}${s.action}`}
                      className="flex flex-col gap-2 rounded-lg border border-bd bg-surface p-3 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="flex min-w-0 flex-col gap-1">
                        <p className="text-sm font-medium text-t1">{s.action}</p>
                        <p className="text-xs text-t2">{s.reason}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-t2">
                          <span>
                            Dept:{" "}
                            <strong className="text-t1">
                              {departments.find((d) => d.id === s.dept)?.short ?? "Not clear"}
                            </strong>
                          </span>
                          <span>
                            Deadline: <strong className="text-t1">{s.deadline || "Not given"}</strong>
                          </span>
                          <span>
                            Priority: <strong className="text-t1">{s.priority}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => setPos(toSec(s.ts))}
                            className="font-mono font-semibold text-primary-600 hover:underline cursor-pointer"
                          >
                            {s.ts} ▶
                          </button>
                          <ConfidenceMeter level={s.confidence} />
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <Button size="s" variant="secondary" icon={Plus} onClick={() => addSuggestions([s])}>
                          Add
                        </Button>
                        <Button
                          size="s"
                          variant="ghost"
                          icon={X}
                          aria-label={`Dismiss: ${s.action}`}
                          onClick={() => setSuggestions((list) => list?.filter((x) => x !== s) ?? null)}
                        />
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>

          {content.carriedForward && (
            <div className="space-y-1.5 pt-2">
              <h3 className="text-sm font-bold text-t1">{paras.length + 3}. Items carried forward</h3>
              <ul className="list-disc space-y-1 pl-5 text-xs text-t2">
                {content.carriedForward.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4 flex flex-col items-end gap-2 border-t border-bd pt-5 text-xs">
            <span className="font-semibold text-t2">Approved by</span>
            <div className="rounded-lg border border-dashed border-bd-strong bg-subtle px-4 py-2 text-t2">
              {`Signature block — ${office.designation} (digital signature on approval)`}
            </div>
          </div>
        </section>
      </div>
        </>
      )}

      {/* Modals */}
      <Modal
        open={redraft}
        onClose={() => !drafting && setRedraft(false)}
        title="Draft again with AI?"
        footer={
          <>
            <Button variant="secondary" disabled={drafting} onClick={() => setRedraft(false)}>
              Cancel
            </Button>
            <Button icon={Sparkles} loading={drafting} onClick={generate}>
              Replace the draft
            </Button>
          </>
        }
      >
        <p className="text-sm text-t1">
          AI reads this meeting’s transcript and writes a new draft. It replaces the current draft, including edits and
          verifications.
        </p>
        <p className="text-xs text-t2">
          {`The transcript is sent to ${ai?.label ?? "the AI service"} without officer names or contact details.`}{" "}
          Nothing becomes official until you verify it and the Chair signs.
        </p>
      </Modal>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Send for Chair approval?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Keep reviewing
            </Button>
            <Button
              icon={Send}
              onClick={async () => {
                if (await run(() => api("POST", "/proceedings/send", draft()))) {
                  window.location.assign(demo ? "/approval" : "/section");
                } else {
                  setConfirm(false);
                }
              }}
            >
              Send to Chair
            </Button>
          </>
        }
      >
        <p className="text-sm text-t1">
          {verified} of {total} items are verified.{" "}
          {verified < total && (
            <span className="font-semibold text-st-due">
              {total - verified} unverified items will be shown to the Chair as AI-generated.
            </span>
          )}
        </p>
        <p className="flex items-center gap-1.5 text-xs text-t2">
          <Sparkles size={13} className="text-ai-icon" aria-hidden /> Your edits are recorded so the Chair can compare
          them with the AI draft.
        </p>
      </Modal>
    </div>
  );
}
