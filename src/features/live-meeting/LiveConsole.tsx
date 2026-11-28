"use client";

import LiveInput from "./LiveInput";
import { toIso } from "@/lib/dates";
import { useChange, useLiveSession, usePortal } from "@/providers/PortalProvider";
import { api, errorMessage } from "@/lib/apiClient";
import type { AgendaItem, Detection, TranscriptLine } from "@/types/portal";
import Link from "@/components/ui/AppLink";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUpCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  Cpu,
  EyeOff,
  Flag,
  Gavel,
  Languages,
  MessageSquarePlus,
  Mic,
  MicOff,
  MonitorUp,
  Pause,
  Play,
  Plus,
  Search,
  SkipForward,
  Sparkles,
  Square,
  Users,
} from "@/components/icons";
import Button from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Form";
import { Alert, Modal, Tabs } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";
import { Emblem } from "@/components/layout/Shell";
import DetectionCard from "./DetectionCard";
import ItemContext, { RecordedItemContext } from "./ItemContext";
import TranscriptLineItem from "./TranscriptLineItem";

type Sim = "none" | "mic" | "offline" | "ai" | "sync" | "slow";
const simLabels: Record<Sim, string> = {
  none: "Normal",
  mic: "Mic lost",
  offline: "Offline",
  ai: "AI down",
  sync: "Pending sync",
  slow: "AI slow",
};

const fmt = (sec: number) =>
  [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), sec % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");

const agendaAt = (agenda: AgendaItem[], item: number): AgendaItem[] =>
  agenda.map((a) =>
    a.no === item
      ? { ...a, status: "Current", used: a.used ?? 0 }
      : a.no < item && a.status !== "Skipped"
        ? { ...a, status: "Done", used: a.used ?? a.minutes }
        : a.no > item
          ? { ...a, status: "Upcoming" }
          : a,
  );

export default function LiveConsole() {
  const {
    ai: service,
    demo,
    role,
    running,
    actionPoints,
    content,
    deptById,
    office,
    next,
    isState,
    agenda: baseAgenda,
    agendaTotal,
    departments,
    transcript: script,
    detected: detectedSeed,
    live,
    officers,
  } = usePortal();
  const chairs = role === "chair" && !demo;
  const home = chairs ? "/chair" : "/section";
  const session = useLiveSession();
  const ai = service;
  const run = useChange();
  const { itemContext: context } = content;
  const contextPoint = actionPoints.find((a) => a.id === context?.actionPoint);
  const openingItem = baseAgenda.find((a) => a.status === "Current")?.no;
  const router = useRouter();
  const toast = useToast();
  const started = running ? Date.parse(running.startedAt) : 0;
  const sinceStart = () => (started ? Math.max(0, Math.floor((Date.now() - started) / 1000)) : 0);
  const [elapsed, setElapsed] = useState(() => (demo ? 1 * 3600 + 12 * 60 + 45 : 0));
  const [paused, setPaused] = useState(false);
  const [confidential, setConfidential] = useState(live.confidential);
  const [lines, setLines] = useState(demo ? 3 : script.length);
  const [extraLines, setExtraLines] = useState<TranscriptLine[]>([]);
  const rejectStorageKey = `tl-rejected-${office.id}-${running?.no ?? 0}`;
  const detectionSig = (d: Pick<Detection, "atLine" | "text">) => `${d.atLine}:${d.text.trim().toLowerCase()}`;
  const [detected, setDetected] = useState<Detection[]>(() => (demo && ai ? [] : detectedSeed));
  const [captured, setCaptured] = useState(live.captured);
  const [agenda, setAgenda] = useState<AgendaItem[]>(() => agendaAt(baseAgenda, live.item));
  const [tab, setTab] = useState<"ai" | "context" | "quick">("ai");
  const [translate, setTranslate] = useState(false);
  const [q, setQ] = useState("");
  const [atBottom, setAtBottom] = useState(true);
  const [assigned, setAssigned] = useState<Record<string, string>>({});
  const [assigning, setAssigning] = useState<string | null>(null);
  const [endOpen, setEndOpen] = useState(false);
  const [allDiscussed, setAllDiscussed] = useState(false);
  const [autoStart, setAutoStart] = useState(false);
  const [sim, setSim] = useState<Sim>("none");
  const [quick, setQuick] = useState<{ label: string; text: string } | null>(null);
  const [notes, setNotes] = useState<{ no: number; label: string; text: string; at: string }[]>([]);
  const [adhoc, setAdhoc] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const st = params.get("state");
    if (st && st in simLabels) setSim(st as Sim);
    if (params.get("autostart") === "1") setAutoStart(true);
  }, []);

  useEffect(() => {
    if (demo && paused) return;
    if (!demo) setElapsed(sinceStart());
    const id = setInterval(() => setElapsed((e) => (demo ? e + 1 : sinceStart())), 1000);
    return () => clearInterval(id);
  }, [paused]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (demo) return;
    setAgenda(agendaAt(baseAgenda, session.item));
    setConfidential(session.confidential);
    setCaptured(session.captured);
  }, [demo, baseAgenda, session.item, session.confidential, session.captured]);

  useEffect(() => {
    if (!demo) return setLines(script.length);
    if (paused || confidential || sim === "mic" || sim === "offline" || sim === "ai" || lines >= script.length) return;
    const id = setTimeout(() => setLines((n) => n + 1), 3500);
    return () => clearTimeout(id);
  }, [demo, lines, paused, confidential, sim, script.length]);

  const shown = useMemo(() => {
    const base = script.slice(0, lines);
    return [...base, ...extraLines];
  }, [lines, extraLines, script]);

  const asked = useRef(lines - 1);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const [aiProblem, setAiProblem] = useState<string | null>(null);
  useEffect(() => {
    if (!ai || confidential || lines < 1 || lines <= asked.current || script[lines - 1]?.confidential) return;
    asked.current = lines;
    queue.current = queue.current
      .then(() => api<{ detections: Omit<Detection, "id" | "state">[] }>("POST", "/live/detect", { upTo: lines }))
      .then(
        ({ detections }) => {
          setAiProblem(null);
          let rejected: string[] = [];
          try {
            rejected = JSON.parse(sessionStorage.getItem(rejectStorageKey) || "[]");
          } catch {
            rejected = [];
          }
          setDetected((list) => {
            const seen = new Set(list.map(detectionSig));
            const seenAtLines = new Set(list.filter((x) => x.state === "accepted").map((x) => x.atLine));
            const fresh = detections
              .filter((d) => !seen.has(detectionSig(d)) && !seenAtLines.has(d.atLine) && !rejected.includes(detectionSig(d)))
              .map((d, i): Detection => ({ ...d, id: `g${lines}-${i}`, state: "pending" }));
            return fresh.length ? [...list, ...fresh] : list;
          });
        },
        (e) => setAiProblem(errorMessage(e)),
      );
  }, [ai, confidential, lines, script]);

  useEffect(() => {
    if (atBottom && scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [shown, atBottom]);

  const toggleConfidential = () => {
    const on = !confidential;
    setConfidential(on);
    run(() => api("PATCH", "/live", { confidential: on }));
    if (on)
      setExtraLines((x) => [
        ...x,
        {
          t: fmt(elapsed).slice(3),
          speaker: null,
          lang: "EN",
          text: "",
          confidential: "Transcript paused for confidential discussion",
        },
      ]);
    toast(
      on
        ? "Confidential mode on — transcript paused, audio not stored"
        : "Confidential mode off — transcript resumed",
      next ? "warning" : "info",
    );
  };

  const [mic, setMic] = useState(false);
  const recording = demo || mic;
  const [ending, setEnding] = useState(false);
  const finish = async () => {
    if (demo) return router.push(`/review?report=1`);
    setEnding(true);
    const done = await run(() => api<{ ended: number }>("POST", "/live/end"));
    setEnding(false);
    if (done) window.location.assign(chairs ? `${home}?ended=${done.data.ended}` : `/review?report=1`);
    else setEndOpen(false);
  };

  const current = agenda.find((a) => a.status === "Current");
  const advance = (mark: "Done" | "Skipped") => {
    const i = agenda.findIndex((a) => a.status === "Current");
    if (i < 0) return;
    const to = agenda[i + 1];
    if (!to) {
      setAgenda(agenda.map((a, n) => (n === i ? { ...a, status: mark } : a)));
      setAllDiscussed(true);
      setEndOpen(true);
      return;
    }
    setAgenda(
      agenda.map((a, n) =>
        n === i ? { ...a, status: mark } : n === i + 1 ? { ...a, status: "Current", used: 0 } : a,
      ),
    );
    run(() => api("PATCH", "/live", { item: to.no }));
    toast(`Item ${to.no} is now current · Hall & lounge displays updated`, "info");
  };

  const addItem = () => {
    if (!adhoc?.trim()) return;
    const i = agenda.findIndex((a) => a.status === "Current");
    const afterNo = current?.no ?? agenda[agenda.length - 1]?.no ?? 0;
    if (!demo) {
      run(async () => {
        const res = await api("POST", "/live/items", {
          title: adhoc.trim(),
          dept: current?.dept || departments[0]?.id || "",
          after: afterNo,
        });
        if (!current) await api("PATCH", "/live", { item: afterNo + 1 });
        return res;
      }).then((ok) => ok && toast("Point added to agenda"));
      setAdhoc(null);
      return;
    }
    const no = Math.max(...agenda.map((a) => a.no)) + 1;
    setAgenda([
      ...agenda.slice(0, i + 1),
      {
        no,
        title: adhoc.trim(),
        dept: current?.dept ?? departments[0]?.id ?? "",
        minutes: 5,
        status: "Upcoming",
        source: "Manual",
      },
      ...agenda.slice(i + 1),
    ]);
    setAdhoc(null);
    toast("Ad-hoc item added after the current item");
  };

  const visibleDetected = useMemo(() => {
    const map = new Map<string, Detection>();
    for (const d of detected) {
      if (d.atLine > lines) continue;
      const sig = detectionSig(d);
      const prev = map.get(sig);
      if (!prev || d.state === "accepted") map.set(sig, d);
    }
    return [...map.values()];
  }, [detected, lines]);
  const decide = (id: string, state: Detection["state"]) => {
    setDetected((list) => list.map((d) => (d.id === id ? { ...d, state } : d)));
    const d = detected.find((x) => x.id === id);
    if (state === "rejected" && d) {
      try {
        const prev: string[] = JSON.parse(sessionStorage.getItem(rejectStorageKey) || "[]");
        const sig = detectionSig(d);
        if (!prev.includes(sig)) sessionStorage.setItem(rejectStorageKey, JSON.stringify([...prev, sig]));
      } catch {
        // ignore storage errors
      }
    }
    if (state === "accepted" && d) {
      setCaptured((c) => c + 1);
      const { kind, text, dept, officer, deadline, parsed, confidence, atLine, agendaNo } = d;
      run(() =>
        api("POST", "/live/accept", { kind, text, dept, officer, deadline, parsed, confidence, atLine }),
      ).then(
        (ok) =>
          ok &&
          toast(
            `Verified by ${office.section.officer}${agendaNo ? ` · tagged to Agenda #${agendaNo}` : ""} and added to draft proceedings`,
          ),
      );
    }
  };

  const filtered = q
    ? shown.filter((l) => `${l.text} ${l.speaker?.name ?? ""}`.toLowerCase().includes(q.toLowerCase()))
    : shown;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-t1 lg:h-screen lg:overflow-hidden">
      <a href="#transcript" className="skip-link">
        Skip to live transcript
      </a>

      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-bd bg-surface px-4 py-2.5 shadow-2xs shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={home}
            aria-label="Back to dashboard"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-bd bg-subtle text-t1 hover:bg-sunken transition-colors"
          >
            <ArrowLeft size={17} />
          </Link>
          <Emblem size={34} />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-st-overdue-bg px-2.5 py-0.5 text-[11px] font-bold text-recording">
                <span className="h-2 w-2 rounded-full bg-recording animate-pulse" /> LIVE
              </span>
              <span className="text-sm font-bold text-t1 truncate">{`${office.meetingName} #${next.no}`}</span>
            </div>
            <span className="text-xs text-t2 truncate">
              {`${next.date} · ${next.venue}${next.vc ? ` + ${next.vc}` : ""} · Chair: ${office.designation}`}
            </span>
          </div>
        </div>

        {/* Recording & Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Recording controls"
            className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 transition-colors ${recording && !paused
                ? "border-recording/40 bg-recording/5"
                : "border-bd bg-subtle"
              }`}
          >
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold ${paused || !recording ? "text-t3" : "text-recording"
                }`}
            >
              {recording && !paused && <span className="h-2 w-2 rounded-full bg-recording animate-pulse" aria-hidden />}
              {paused ? "❚❚ PAUSED" : recording ? "REC" : "Mic off"}
            </span>
            <span className="font-mono text-sm font-bold text-t1 tabular-nums" aria-live="off">
              {fmt(elapsed)}
            </span>
            {!demo && (
              <Button size="s" variant="secondary" icon={paused ? Play : Pause} onClick={() => setPaused((p) => !p)}>
                {paused ? "Resume" : "Pause"}
              </Button>
            )}
            <Button
              size="s"
              variant="danger"
              icon={Square}
              onClick={() => {
                setAllDiscussed(false);
                setEndOpen(true);
              }}
            >
              {demo ? "Stop" : "End meeting"}
            </Button>
          </div>

          <button
            type="button"
            onClick={toggleConfidential}
            aria-pressed={confidential}
            title="Pause transcript for confidential discussion"
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${confidential
                ? "border-st-due bg-st-due-bg text-st-due"
                : "border-bd bg-surface text-t2 hover:bg-sunken"
              }`}
          >
            <EyeOff size={15} aria-hidden /> Confidential {confidential ? "ON" : "off"}
          </button>

          <div className="hidden xl:flex items-center gap-3 rounded-lg border border-bd bg-subtle px-3 py-1.5 text-xs text-t2">
            {demo && (
              <span className="inline-flex items-center gap-1" title="Microphone">
                {sim === "mic" ? <MicOff size={14} className="text-st-overdue" /> : <Mic size={14} />}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Cpu size={14} />
              <span
                className={`h-2 w-2 rounded-full ${sim === "slow"
                    ? "bg-st-due"
                    : sim === "offline" || sim === "ai" || (!demo && !ai)
                      ? "bg-st-overdue"
                      : "bg-st-completed"
                  }`}
              />
              {demo
                ? `Bhashini · ${sim === "slow"
                  ? "Slow"
                  : sim === "offline"
                    ? "Offline"
                    : sim === "ai"
                      ? "Unavailable"
                      : "Connected"
                }`
                : ai?.label ?? "AI off"}
            </span>
            {demo && (
              <span className="inline-flex items-center gap-1">
                <Users size={14} /> {`${officers - 3}/${officers} present`}
              </span>
            )}
          </div>

          <Button size="s" variant="secondary" icon={MonitorUp} onClick={() => window.open("/display/hall", "_blank")}>
            LED Display
          </Button>
        </div>
      </header>

      {/* Simulation / Error Banner */}
      {sim !== "none" && (
        <div className="px-4 pt-3 shrink-0">
          {sim === "mic" && (
            <Alert
              tone="error"
              title="Microphone disconnected — nothing is being recorded"
              action={
                <Button size="s" variant="secondary" onClick={() => setSim("none")}>
                  Reconnect
                </Button>
              }
            >
              Transcript and AI detection have stopped. Check the cable or choose another microphone.
            </Alert>
          )}
          {sim === "offline" && (
            <Alert
              tone="warning"
              title="Network offline — recording on this laptop only"
              action={
                <Button size="s" variant="secondary" onClick={() => setSim("sync")}>
                  Retry
                </Button>
              }
            >
              Live transcript, AI detection and the LED display are not updating until connection returns.
            </Alert>
          )}
          {sim === "ai" && (
            <Alert
              tone="error"
              title="AI engine unavailable"
              action={
                <Button size="s" variant="secondary" onClick={() => setSim("none")}>
                  Retry
                </Button>
              }
            >
              Audio is still being recorded. Note decisions by hand under Quick Actions.
            </Alert>
          )}
          {sim === "sync" && (
            <Alert
              tone="info"
              title="Local recording waiting to sync · 4 min 12 s"
              action={
                <Button size="s" variant="secondary" onClick={() => setSim("none")}>
                  Sync now
                </Button>
              }
            >
              Recorded while offline. Transcript will appear after upload.
            </Alert>
          )}
          {sim === "slow" && (
            <Alert tone="warning" title="AI engine is slow">
              Transcript is running about 20 seconds behind speech.
            </Alert>
          )}
        </div>
      )}

      {/* 3-Column Live Workspace */}
      <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-[290px_1fr_360px] gap-4 p-4 overflow-y-auto lg:overflow-hidden">
        {/* Left: Department & Agenda Queue */}
        <aside
          aria-label="Agenda"
          className="flex flex-col gap-3 rounded-2xl border border-bd bg-surface p-4 shadow-xs min-h-0"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-t2">Agenda Queue</h2>
            <span className="text-xs font-medium text-t2 tabular-nums">
              {agenda.filter((a) => a.status === "Done").length}/{agendaTotal} done
            </span>
          </div>

          <ol className="flex-1 space-y-2 overflow-y-auto pr-1" tabIndex={0} aria-label="Agenda">
            {agenda.map((a) => {
              const over = (a.used ?? 0) > a.minutes;
              const d = deptById(a.dept);
              const isCurrent = a.status === "Current";
              const isDone = a.status === "Done";
              return (
                <li
                  key={a.no}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex items-start gap-2.5 rounded-xl border p-2.5 transition-all ${isCurrent
                      ? "border-primary-600 bg-primary-50/70 shadow-2xs"
                      : isDone
                        ? "border-bd/60 bg-subtle/50 opacity-65"
                        : "border-bd bg-surface"
                    }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${isCurrent
                        ? "bg-primary-600 text-on-primary"
                        : isDone
                          ? "bg-st-completed-bg text-st-completed"
                          : "bg-sunken text-t2"
                      }`}
                  >
                    {isDone ? <Check size={13} aria-label="Done" /> : a.no}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-xs font-semibold text-t1 leading-snug line-clamp-2">{a.title}</span>
                    <span className="text-[11px] text-t2">
                      {d.short} · {a.status === "Upcoming" ? `${a.minutes} min` : `${Math.round(a.used ?? 0)}/${a.minutes} min`}
                    </span>
                    {isCurrent && (
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-bd">
                        <div
                          className={`h-full rounded-full ${over ? "bg-st-due" : "bg-accent-fill"}`}
                          style={{ width: `${Math.min(100, ((a.used ?? 0) / a.minutes) * 100)}%` }}
                        />
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="flex flex-col gap-2 border-t border-bd pt-3">
            <Button size="m" full iconRight={SkipForward} onClick={() => advance("Done")}>
              Call Next Item
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button size="s" variant="secondary" icon={SkipForward} onClick={() => advance("Skipped")}>
                Skip
              </Button>
              <Button size="s" variant="secondary" icon={Plus} onClick={() => setAdhoc("")}>
                Ad-hoc
              </Button>
            </div>
          </div>
        </aside>

        {/* Center: Live Transcript */}
        <section
          aria-labelledby="tr-h"
          className="relative flex flex-col rounded-2xl border border-bd bg-surface shadow-xs min-h-[400px] lg:min-h-0 overflow-hidden"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-bd px-5 py-3.5 bg-subtle/40">
            <div className="flex flex-col min-w-0">
              <h2 id="tr-h" className="text-sm font-bold text-t1">
                Live Transcript
              </h2>
              {current && (
                <span className="text-xs text-primary-700 font-medium truncate">
                  Now reviewing: Item {current.no} · {current.title}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <label className="relative flex items-center">
                <Search size={14} className="pointer-events-none absolute left-2.5 text-t3" aria-hidden />
                <input
                  placeholder="Search transcript"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  aria-label="Search transcript"
                  className="h-8 w-40 rounded-lg border border-bd bg-surface pl-8 pr-2.5 text-xs text-t1 placeholder:text-t3 focus:border-primary-600 focus:outline-none"
                />
              </label>
              <button
                type="button"
                onClick={() => setTranslate((v) => !v)}
                aria-pressed={translate}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${translate
                    ? "border-primary-600 bg-primary-50 text-primary-700"
                    : "border-bd bg-surface text-t2 hover:bg-sunken"
                  }`}
              >
                <Languages size={14} aria-hidden /> Bilingual
              </button>
            </div>
          </div>

          <div
            id="transcript"
            ref={scroller}
            tabIndex={0}
            aria-live="polite"
            onScroll={(e) => {
              const el = e.currentTarget;
              setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 40);
            }}
            className="flex-1 space-y-3 overflow-y-auto p-5"
          >
            {filtered.map((l, i) =>
              l.confidential ? (
                <div
                  key={i}
                  className="flex items-center justify-center gap-2 rounded-xl border border-st-due/30 bg-st-due-bg/50 px-4 py-2.5 text-xs font-medium text-st-due"
                >
                  <EyeOff size={15} aria-hidden /> {l.confidential}
                </div>
              ) : (
                <TranscriptLineItem
                  key={i}
                  line={l}
                  translate={translate}
                  assignedTo={assigned[`${i}`]}
                  assigning={assigning === `${i}`}
                  onAssign={() => setAssigning(assigning === `${i}` ? null : `${i}`)}
                  onPick={(name) => {
                    setAssigned({ ...assigned, [`${i}`]: name });
                    setAssigning(null);
                    toast(`Speaker assigned: ${name}`);
                  }}
                  fresh={i === filtered.length - 1 && !q}
                />
              ),
            )}
            {!paused &&
              !confidential &&
              (sim === "none" || sim === "slow" || sim === "sync") &&
              lines < script.length &&
              !q && (
                <div className="flex items-center gap-1.5 px-2 py-1" aria-hidden>
                  <span className="h-2 w-2 rounded-full bg-t3 animate-bounce" />
                  <span className="h-2 w-2 rounded-full bg-t3 animate-bounce [animation-delay:150ms]" />
                  <span className="h-2 w-2 rounded-full bg-t3 animate-bounce [animation-delay:300ms]" />
                </div>
              )}
          </div>

          {!demo && (
            <div className="border-t border-bd bg-subtle/40 p-3">
              <LiveInput elapsed={fmt(elapsed)} paused={paused || confidential} autoStart={autoStart} onMic={setMic} />
            </div>
          )}

          {!atBottom && (
            <button
              type="button"
              onClick={() => {
                setAtBottom(true);
                if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
              }}
              className="absolute bottom-16 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-primary-600 px-3.5 py-1.5 text-xs font-semibold text-on-primary shadow-md hover:bg-primary-700 cursor-pointer"
            >
              <ArrowDown size={13} aria-hidden /> Jump to live
            </button>
          )}
        </section>

        {/* Right: AI Detections, Context & Chair Decisions */}
        <aside
          aria-label="AI detection and item context"
          className="flex flex-col rounded-2xl border border-bd bg-surface shadow-xs min-h-[400px] lg:min-h-0 overflow-hidden"
        >
          <div className="px-4 pt-2">
            <Tabs
              tabs={[
                {
                  id: "ai",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles size={13} aria-hidden /> AI Detected
                    </span>
                  ),
                  count: visibleDetected.filter((d) => d.state === "pending").length,
                },
                { id: "context", label: "Item ATR" },
                { id: "quick", label: "Decisions" },
              ]}
              value={tab}
              onChange={setTab}
            />
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {tab === "ai" && (
              <>
                <div className="flex items-center gap-2 rounded-xl border border-st-completed/30 bg-st-completed-bg/50 px-3.5 py-2 text-xs font-medium text-st-completed">
                  <CheckCircle2 size={16} aria-hidden />
                  <span>
                    <strong className="font-bold">{captured}</strong> action points captured
                  </span>
                </div>
                {aiProblem && (
                  <p className="text-xs font-medium text-st-due" role="status">
                    {aiProblem}
                  </p>
                )}
                {visibleDetected.length === 0 && (
                  <p className="text-sm text-t2">Listening for decisions, instructions and deadlines…</p>
                )}
                {[...visibleDetected].reverse().map((d) => (
                  <DetectionCard
                    key={d.id}
                    d={d}
                    onDecide={decide}
                    onEdit={(text) => setDetected((l) => l.map((x) => (x.id === d.id ? { ...x, text } : x)))}
                  />
                ))}
              </>
            )}

            {tab === "context" &&
              (context && contextPoint && current?.status === "Current" && current.no === openingItem ? (
                <ItemContext context={context} point={contextPoint} />
              ) : (
                <RecordedItemContext item={current} />
              ))}

            {tab === "quick" && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { icon: Gavel, label: "Mark as Decided" },
                    { icon: Users, label: "Assign Department" },
                    { icon: CalendarClock, label: "Set Deadline" },
                    { icon: Flag, label: "Mark Urgent" },
                    { icon: MessageSquarePlus, label: "Add Note" },
                    { icon: ArrowUpCircle, label: "Escalate" },
                  ].map((a) => (
                    <button
                      key={a.label}
                      type="button"
                      onClick={() => setQuick({ label: a.label, text: "" })}
                      className="flex flex-col items-center justify-center gap-2 rounded-xl border border-bd bg-subtle/60 p-3.5 text-center text-xs font-semibold text-t1 hover:border-primary-500/50 hover:bg-primary-50/50 transition-all cursor-pointer"
                    >
                      <a.icon size={20} className="text-primary-600" aria-hidden />
                      {a.label}
                    </button>
                  ))}
                </div>
                {notes.filter((n) => n.no === current?.no).length > 0 && (
                  <ul className="mt-3 space-y-2 border-t border-bd pt-3 text-xs text-t2">
                    {notes
                      .filter((n) => n.no === current?.no)
                      .map((n, k) => (
                        <li key={k} className="rounded-lg bg-subtle p-2">
                          <strong className="text-t1">
                            {n.at} · {n.label}:
                          </strong>{" "}
                          {n.text}
                        </li>
                      ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Floating Ask AI & Sim Bar */}
      <Link
        href={isState ? "/ask?q=What+did+Revenue+promise+in+the+last+meeting%3F" : "/ask?q=overdue"}
        className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full border border-ai-border bg-ai-bg px-4 py-2.5 text-xs font-semibold text-ai-text shadow-lg hover:scale-105 transition-transform"
      >
        <Sparkles size={16} aria-hidden /> Ask AI
      </Link>

      {demo && (
        <div
          aria-label="Prototype: simulate states"
          className="fixed bottom-5 left-5 z-30 hidden sm:flex items-center gap-1 rounded-full border border-bd bg-surface/95 px-3 py-1.5 text-xs shadow-lg backdrop-blur"
        >
          <span className="mr-1 text-t3 font-medium">Simulate:</span>
          {(Object.keys(simLabels) as Sim[]).map((x) => (
            <button
              key={x}
              type="button"
              aria-pressed={sim === x}
              onClick={() => setSim(x)}
              className={`rounded-full px-2 py-0.5 font-medium transition-colors cursor-pointer ${sim === x ? "bg-primary-600 text-on-primary" : "text-t2 hover:bg-sunken"
                }`}
            >
              {simLabels[x]}
            </button>
          ))}
        </div>
      )}

      {/* Modals */}
      <Modal
        open={quick !== null}
        onClose={() => setQuick(null)}
        size="s"
        title={`${quick?.label} · Item ${current?.no}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setQuick(null)}>
              Cancel
            </Button>
            <Button
              disabled={!quick?.text.trim()}
              onClick={() => {
                if (!quick || !current) return;
                const text =
                  quick.label === "Set Deadline" ? quick.text.split("-").reverse().join("-") : quick.text.trim();
                setNotes([{ no: current.no, label: quick.label, text, at: fmt(elapsed) }, ...notes]);
                setQuick(null);
                run(() => api("POST", "/live/notes", { item: current.no, label: quick.label, text })).then(
                  (ok) => ok && toast("Recorded against this item"),
                );
              }}
            >
              Record
            </Button>
          </>
        }
      >
        {quick?.label === "Set Deadline" ? (
          <Input
            label="Deadline"
            type="date"
            min={toIso(next.date)}
            required
            value={quick.text}
            onChange={(e) => setQuick({ ...quick, text: e.target.value })}
          />
        ) : quick?.label === "Assign Department" ? (
          <Select
            label="Department"
            required
            options={["", ...departments.map((d) => d.name)]}
            value={quick.text}
            onChange={(e) => setQuick({ ...quick, text: e.target.value })}
          />
        ) : (
          <Textarea
            label={quick?.label === "Mark as Decided" ? "Decision" : quick?.label === "Add Note" ? "Note" : "Reason"}
            required
            rows={3}
            value={quick?.text ?? ""}
            onChange={(e) => quick && setQuick({ ...quick, text: e.target.value })}
          />
        )}
      </Modal>

      <Modal
        open={adhoc !== null}
        onClose={() => setAdhoc(null)}
        size="s"
        title="Add an ad-hoc item"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAdhoc(null)}>
              Cancel
            </Button>
            <Button disabled={!adhoc?.trim()} onClick={addItem}>
              Add after current item
            </Button>
          </>
        }
      >
        <Input label="Item title" required value={adhoc ?? ""} onChange={(e) => setAdhoc(e.target.value)} />
      </Modal>

      <Modal
        open={endOpen}
        onClose={() => {
          setEndOpen(false);
          setAllDiscussed(false);
        }}
        title={allDiscussed ? "All points discussed — End meeting?" : "End meeting?"}
        footer={
          <>
            {allDiscussed && (
              <Button
                variant="secondary"
                onClick={() => {
                  setEndOpen(false);
                  setAllDiscussed(false);
                  setAdhoc("");
                }}
              >
                Add another point
              </Button>
            )}
            <Button
              variant="secondary"
              onClick={() => {
                setEndOpen(false);
                setAllDiscussed(false);
              }}
            >
              {demo ? "Continue recording" : "Continue meeting"}
            </Button>
            <Button variant="danger" icon={Square} loading={ending} onClick={finish}>
              End meeting
            </Button>
          </>
        }
      >
        <p className="text-sm text-t1">
          {demo ? "Recording will stop at" : "The meeting has run for"} <strong>{fmt(elapsed)}</strong>. The transcript
          and the accepted action points will be ready for review.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-t2">
          <li>
            {agenda.filter((a) => a.status === "Done").length} of {agendaTotal} agenda items discussed — the rest will
            be carried forward.
          </li>
          <li>
            {captured} action points captured live;{" "}
            {detected.filter((d) => d.state === "pending" && d.atLine <= lines).length} detections still unreviewed.
          </li>
        </ul>
      </Modal>
    </div>
  );
}
