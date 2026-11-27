"use client";

import { downloadText } from "@/lib/csv";
import { applyScope } from "./scope";
import { usePortal } from "@/providers/PortalProvider";
import { api, errorMessage } from "@/lib/apiClient";
import Link from "@/components/ui/AppLink";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Copy, FileDown, History, Lock, Play, Plus, SearchX, Sparkles } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Card";
import { AiBadge, DeptTag, StatusChip } from "@/components/ui/Chips";
import { Drawer } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";
import type { AskAnswer, AskSource } from "@/types/portal";

type Turn = { q: string; a: AskAnswer | { kind: "failed"; text: string } | null };

export default function AskAI() {
  const { departments, meetings, office, ai, content, isState, last, today, deptById } = usePortal();
  const { prompts } = content;
  const toast = useToast();
  const history = content.askHistory ?? prompts;
  const [turns, setTurns] = useState<Turn[]>([]);
  const [q, setQ] = useState("");
  const [scope, setScope] = useState("All meetings");
  const [deptScope, setDeptScope] = useState("All departments");
  const [dates, setDates] = useState("Any date");
  const [saved, setSaved] = useState<string[]>([]);
  const [source, setSource] = useState<AskSource | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const answerLast = (a: Turn["a"]) => setTurns((t) => t.map((x, i) => (i === t.length - 1 ? { ...x, a } : x)));
  const ask = (question: string) => {
    if (!question.trim()) return;
    setTurns((t) => [...t, { q: question, a: null }]);
    setQ("");
    const scoped = { meetings: scope, dept: deptScope, dates };
    api<AskAnswer>("POST", "/ask", { question: question.trim() }).then(
      (a) => answerLast(applyScope(a, scoped, meetings, office.meetingName, today.date, deptById)),
      (e) => answerLast({ kind: "failed", text: errorMessage(e) }),
    );
  };

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("q");
    if (initial) ask(initial);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr] min-h-[calc(100vh-10rem)]">
      {/* History Sidebar */}
      <aside
        aria-label="Previous questions"
        className="flex flex-col gap-4 rounded-2xl border border-bd bg-surface p-4 shadow-xs"
      >
        <Button full variant="secondary" icon={Plus} onClick={() => setTurns([])}>
          New question
        </Button>

        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-t3">
            <History size={13} aria-hidden /> Recent
          </span>
          <ul className="space-y-1">
            {history.map((h) => (
              <li key={h}>
                <button
                  type="button"
                  onClick={() => ask(h)}
                  className="w-full rounded-lg px-2.5 py-2 text-left text-xs text-t1 hover:bg-sunken transition-colors line-clamp-2 cursor-pointer"
                >
                  {h}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-1.5 border-t border-bd pt-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-t3">Saved answers</span>
          {saved.length === 0 ? (
            <span className="text-xs text-t3">Nothing saved yet.</span>
          ) : (
            <ul className="space-y-1">
              {saved.map((h) => (
                <li key={h}>
                  <button
                    type="button"
                    onClick={() => ask(h)}
                    className="w-full rounded-lg px-2.5 py-2 text-left text-xs text-primary-700 hover:bg-primary-50/50 transition-colors line-clamp-2 cursor-pointer"
                  >
                    {h}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {/* Main Chat */}
      <section className="flex flex-col rounded-2xl border border-bd bg-surface shadow-xs overflow-hidden">
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {turns.length === 0 ? (
            <div className="mx-auto flex max-w-2xl flex-col items-center justify-center gap-4 py-12 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-ai-border bg-ai-bg text-ai-icon shadow-xs">
                <Sparkles size={28} aria-hidden />
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-t1 sm:text-3xl">Ask about any TL meeting</h1>
              <p className="text-sm text-t2 max-w-lg">
                Answers come from approved proceedings and transcripts you are allowed to see, with links to the exact
                moment.
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {prompts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => ask(p)}
                    className="rounded-xl border border-bd bg-subtle px-3.5 py-2 text-xs font-medium text-t1 hover:border-primary-500/40 hover:bg-primary-50/40 transition-colors cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
                {isState && (
                  <button
                    type="button"
                    onClick={() => ask("Show confidential Home department items")}
                    className="rounded-xl border border-bd bg-subtle px-3.5 py-2 text-xs font-medium text-t1 hover:border-primary-500/40 hover:bg-primary-50/40 transition-colors cursor-pointer"
                  >
                    Show confidential Home department items
                  </button>
                )}
              </div>
            </div>
          ) : (
            turns.map((turn, i) => (
              <div key={i} className="space-y-4">
                {/* User Question */}
                <div className="flex items-center justify-end gap-3">
                  <span className="max-w-xl rounded-2xl rounded-tr-sm bg-primary-600 px-4 py-2.5 text-sm font-medium text-on-primary shadow-xs">
                    {turn.q}
                  </span>
                  <Avatar name={office.officer} size={32} />
                </div>

                {/* Answer */}
                {!turn.a ? (
                  <div
                    aria-busy="true"
                    aria-label="Thinking"
                    className="flex flex-col gap-2.5 rounded-2xl border border-ai-border bg-ai-bg/30 p-5"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-ai-text">
                      <Sparkles size={14} aria-hidden /> Searching {last.no} meetings…
                    </span>
                    <div className="skeleton h-3.5 w-11/12" />
                    <div className="skeleton h-3.5 w-3/4" />
                    <div className="skeleton h-3.5 w-3/5" />
                  </div>
                ) : turn.a.kind === "failed" ? (
                  <div
                    role="alert"
                    className="flex flex-col items-start gap-3 rounded-2xl border border-st-overdue/30 bg-st-overdue-bg/40 p-5 text-sm"
                  >
                    <strong className="text-st-overdue">{turn.a.text}</strong>
                    <Button size="s" variant="secondary" onClick={() => ask(turn.q)}>
                      Try again
                    </Button>
                  </div>
                ) : turn.a.kind === "none" ? (
                  <div className="flex flex-col gap-1.5 rounded-2xl border border-bd bg-subtle p-5">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-t1">
                      <SearchX size={17} className="text-t3" aria-hidden /> No answer found in approved records
                    </span>
                    <p className="text-xs text-t2">
                      Try naming a department, scheme or meeting, or widen the scope to all meetings.
                    </p>
                  </div>
                ) : turn.a.kind === "unavailable" ? (
                  <div className="flex flex-col gap-1.5 rounded-2xl border border-bd bg-subtle p-5">
                    <strong className="text-sm text-t1">Source unavailable</strong>
                    <p className="text-xs text-t2">
                      The recording for this meeting has passed its retention date, so the answer cannot be shown with a
                      citation.
                    </p>
                  </div>
                ) : turn.a.kind === "restricted" ? (
                  <div className="flex flex-col gap-1.5 rounded-2xl border border-st-due/30 bg-st-due-bg/40 p-5">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-st-due">
                      <Lock size={16} aria-hidden /> Restricted
                    </span>
                    <p className="text-xs text-t1">
                      Some matching records belong to {turn.a.dept} department meetings marked Restricted. You don’t have
                      access to them, so they were not used in this answer.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4 rounded-lg border border-ai-border bg-surface p-5">
                    <div className="flex items-center justify-between gap-2">
                      <AiBadge />
                      <span className="text-xs text-t2">Grounded in {turn.a.sources.length} source records</span>
                    </div>
                    <div className="space-y-2 text-sm leading-relaxed text-t1">
                      {turn.a.text.map((p, j) => (
                        <p key={j}>{p}</p>
                      ))}
                    </div>

                    <div className="flex flex-col gap-2">
                      <span className="text-xs font-semibold text-t2">Sources</span>
                      <div className="flex flex-wrap gap-2">
                        {turn.a.sources.map((src) => (
                          <button
                            key={src.ts + src.meeting}
                            type="button"
                            onClick={() => setSource(src)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-bd bg-surface px-3 py-1 text-xs font-medium text-primary-700 hover:border-primary-500 hover:bg-primary-50 transition-colors cursor-pointer"
                          >
                            <Play size={11} aria-hidden /> {src.meeting} · {src.date} · {src.ts}
                          </button>
                        ))}
                      </div>
                    </div>

                    {turn.a.related.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <span className="text-xs font-semibold text-t2">Related action points</span>
                        <ul className="divide-y divide-bd rounded-xl border border-bd bg-surface">
                          {turn.a.related.map((r) => {
                            const d = deptById(r.dept);
                            return (
                              <li key={r.id} className="flex flex-wrap items-center gap-2.5 px-3.5 py-2.5 text-xs">
                                <Link href={`/actions/${r.id}`} className="flex flex-1 min-w-44 flex-col hover:text-primary-600">
                                  <span className="font-mono text-[11px] text-t3">{r.id}</span>
                                  <span className="font-semibold text-t1">{r.title}</span>
                                </Link>
                                <DeptTag name={d.short} color={d.color} />
                                <StatusChip status={r.status} size="s" />
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 border-t border-bd pt-3">
                      <Button
                        size="s"
                        variant="ghost"
                        icon={Copy}
                        onClick={() => {
                          navigator.clipboard
                            ?.writeText(turn.a && turn.a.kind === "answer" ? turn.a.text.join("\n\n") : "")
                            .catch(() => {});
                          toast("Answer copied");
                        }}
                      >
                        Copy
                      </Button>
                      <Button
                        size="s"
                        variant="ghost"
                        onClick={() => {
                          setSaved((x) => (x.includes(turn.q) ? x : [...x, turn.q]));
                          toast("Answer saved");
                        }}
                      >
                        Save
                      </Button>
                      <Button
                        size="s"
                        variant="ghost"
                        icon={FileDown}
                        onClick={() =>
                          turn.a?.kind === "answer" &&
                          downloadText(
                            "answer.txt",
                            [
                              turn.q,
                              "",
                              ...turn.a.text,
                              "",
                              ...turn.a.sources.map((x) => `${x.meeting} · ${x.date} · ${x.ts} · ${x.speaker}: ${x.quote}`),
                            ].join("\r\n"),
                          )
                        }
                      >
                        Export as note
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(q);
          }}
          className="border-t border-bd bg-subtle/50 p-4"
        >
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-bd-strong bg-surface p-2 shadow-2xs focus-within:border-primary-600 focus-within:ring-2 focus-within:ring-primary-500/20">
            <Sparkles size={18} className="ml-2 shrink-0 text-ai-icon" aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ask a question about past TL meetings…"
              aria-label="Ask a question"
              className="min-w-48 flex-1 bg-transparent px-2 py-1 text-sm text-t1 placeholder:text-t3 focus:outline-none"
            />
            <select
              aria-label="Scope"
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              className="h-8 rounded-lg border border-bd bg-subtle px-2 text-xs text-t1 cursor-pointer"
            >
              {["All meetings", "TL reviews only", "Sector reviews only"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            <select
              aria-label="Department scope"
              value={deptScope}
              onChange={(e) => setDeptScope(e.target.value)}
              className="h-8 rounded-lg border border-bd bg-subtle px-2 text-xs text-t1 cursor-pointer"
            >
              {["All departments", ...departments.map((d) => d.short)].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            <select
              aria-label="Date range"
              value={dates}
              onChange={(e) => setDates(e.target.value)}
              className="h-8 rounded-lg border border-bd bg-subtle px-2 text-xs text-t1 cursor-pointer"
            >
              {["Any date", "Last 30 days", "Last 3 months", "This year"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!q.trim()}
              aria-label="Ask"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-on-primary hover:bg-primary-700 disabled:opacity-40 cursor-pointer transition-colors"
            >
              <ArrowUp size={18} />
            </button>
          </div>
          <p className="mt-2 text-[11px] text-t3">
            AI-generated answers are based on approved meeting records. Verify before official use.{" "}
            {ai ? `Answered by ${ai.label}.` : "Answers are found by matching words."}
          </p>
        </form>
      </section>

      {/* Source Citation Drawer */}
      <Drawer
        open={!!source}
        onClose={() => setSource(null)}
        title={source?.meeting ?? ""}
        subtitle={source && `${source.date} · transcript at ${source.ts}`}
        width={520}
        footer={
          source && (
            <Button href={`/meetings/m${source.meeting.split("#")[1]}?tab=transcript&t=${source.ts}`}>
              Open at {source.ts}
            </Button>
          )
        }
      >
        {source && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 rounded-xl border border-bd bg-subtle p-3.5 text-xs font-medium text-t1">
              <Play size={16} className="text-primary-600" aria-hidden />
              <span>Playing from {source.ts}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-bd">
                <span className="block h-full w-1/3 rounded-full bg-primary-600" />
              </span>
            </div>
            <div className="flex gap-3 rounded-xl border border-bd p-4">
              <span className="font-mono text-xs text-t3">{source.ts}</span>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-bold text-t1">{source.speaker}</span>
                <p className="text-sm text-t1">
                  <mark className="rounded bg-st-due-bg px-1 text-t1">{source.quote}</mark>
                </p>
              </div>
            </div>
            {isState && (
              <div className="flex gap-3 rounded-xl border border-bd/60 bg-subtle/40 p-4 opacity-70">
                <span className="font-mono text-xs text-t3">+00:24</span>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-t1">Secretary, MA &amp; WS</span>
                  <p className="text-sm text-t2">
                    We will upload the district-wise evidence on the portal by the end of the month.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
