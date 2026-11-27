"use client";

import { useLiveSession, usePortal } from "@/providers/PortalProvider";
import { useHindi } from "@/hooks/useHindi";
import { useEffect, useState } from "react";
import { AlertTriangle, CalendarClock, CheckCircle2, ChevronRight, Sparkles } from "@/components/icons";
import Stage, { Band, NO_ITEM } from "./DisplayStage";

export default function HallDisplay() {
  const { demo, actionPoints, office, next: meeting, agenda, agendaTotal, content, transcript, deptById } = usePortal();
  const hindi = useHindi();
  const captions =
    (demo ? content.captions : undefined) ??
    transcript
      .filter((x) => x.speaker)
      .map((x) => [`${x.speaker!.designation}: ${x.text}`, hindi(`${x.speaker!.designation}: ${x.text}`)]);
  const context = demo ? content.itemContext : undefined;
  const contextPoint = actionPoints.find((a) => a.id === context?.actionPoint && a.daysLeft < 0);
  const live = useLiveSession();
  const item = agenda.find((a) => a.no === live.item) ?? agenda[0] ?? NO_ITEM;
  const next = agenda.find((a) => a.no === item.no + 1);
  const opening = item.status === "Current";
  const captionCount = Math.max(1, captions.length);
  const [used, setUsed] = useState(400);
  const [cap, setCap] = useState(0);

  useEffect(() => {
    const a = setInterval(() => setUsed((u) => u + 1), 1000);
    const b = setInterval(() => setCap((c) => (c + 1) % captionCount), 5000);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, [captionCount]);

  const allotted = item.minutes * 60;
  useEffect(() => setUsed(opening ? Math.round((item.used ?? 0) * 60) : 0), [item.no, item.used, opening]);
  const mmss = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

  return (
    <Stage label="Hall LED display">
      <div className="flex h-full flex-col">
        <Band title={`${office.meetingName} · ${meeting.date}`} subtitle={`${office.org} · ${meeting.venue}`}>
          <span className="rounded-full border border-[var(--led-rec)]/40 bg-[var(--led-rec)]/15 px-5 py-1.5 text-xl font-bold tracking-wider text-[var(--led-rec)]">
            {live.confidential ? "CONFIDENTIAL" : demo ? "● REC" : "● LIVE"}
          </span>
        </Band>

        <div className="grid flex-1 grid-cols-[440px_1fr_440px] gap-8 p-10">
          {/* Left Panel */}
          <aside className="flex flex-col gap-5 rounded-2xl border border-[var(--led-text4)]/20 bg-[var(--led-mid)] p-7">
            <h2 className="text-xl font-bold uppercase tracking-wider text-[var(--led-text3)]">
              Item status &amp; history
            </h2>
            {opening && context && contextPoint ? (
              <>
                <div className="inline-flex items-center gap-3 rounded-xl bg-[var(--led-red)]/15 px-4 py-3 text-xl font-bold text-[var(--led-red)]">
                  <AlertTriangle size={26} aria-hidden />
                  {`${contextPoint.status} · ${-contextPoint.daysLeft} days overdue`}
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-semibold uppercase tracking-wider text-[var(--led-text3)]">
                    {`Last instruction · ${contextPoint.meeting.split("· ")[1]}`}
                  </span>
                  <p className="text-xl leading-snug text-[var(--led-text)]">{contextPoint.lastInstruction}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-semibold uppercase tracking-wider text-[var(--led-text3)]">
                    Original deadline
                  </span>
                  <p className="text-xl text-[var(--led-text)]">
                    {contextPoint.deadline}{" "}
                    <strong className="text-[var(--led-red)]">{`(${-contextPoint.daysLeft} days overdue)`}</strong>
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-semibold uppercase tracking-wider text-[var(--led-text3)]">
                    {`Department update · ${context.update.date}`}
                  </span>
                  <p className="text-xl leading-snug text-[var(--led-text2)]">{context.update.short}</p>
                </div>
              </>
            ) : (
              <div className="space-y-1">
                <span className="text-sm font-semibold uppercase tracking-wider text-[var(--led-text3)]">
                  File number
                </span>
                <p className="text-2xl font-mono text-[var(--led-text)]">{item.fileNo ?? "Not linked"}</p>
              </div>
            )}
          </aside>

          {/* Center Stage */}
          <main className="flex flex-col justify-center gap-6 px-6">
            <span className="text-2xl font-semibold uppercase tracking-wider text-[var(--led-accent-soft)]">
              Item {item.no} of {agendaTotal} — {item.dept ? deptById(item.dept).name : ""}
            </span>
            <h1 className="text-5xl font-bold leading-tight text-[var(--led-text)]">{item.title}</h1>
            <div className="mt-4 flex items-baseline justify-between">
              <span className="font-mono text-6xl font-bold tabular-nums text-[var(--led-text)]">
                {mmss(used)}{" "}
                <span className="text-3xl font-medium text-[var(--led-text3)]">/ {mmss(allotted)}</span>
              </span>
              <span className="text-2xl font-semibold text-[var(--led-text2)]">
                {used > allotted ? "Over time" : "Time used"}
              </span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded-full bg-[var(--led-text4)]/25">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, (used / allotted) * 100)}%`,
                  background: used > allotted ? "var(--led-warn)" : "var(--led-accent)",
                }}
              />
            </div>
          </main>

          {/* Right Panel */}
          <aside className="flex flex-col gap-5 rounded-2xl border border-[var(--led-text4)]/20 bg-[var(--led-mid)] p-7">
            <h2 className="flex items-center gap-2.5 text-xl font-bold uppercase tracking-wider text-[var(--led-text3)]">
              <Sparkles size={24} className="text-[var(--led-accent)]" aria-hidden />
              Action points captured · {live.captured}
            </h2>
            <ul className="space-y-4">
              {content.captured.slice(0, 4).map((c) => (
                <li key={c.t} className="flex items-start gap-3 text-lg text-[var(--led-text)]">
                  <CheckCircle2 size={24} className="mt-0.5 shrink-0 text-[var(--led-ok)]" aria-hidden />
                  <div className="flex flex-col gap-1">
                    <span className="font-medium leading-snug">{c.t}</span>
                    <em className="inline-flex items-center gap-1.5 not-italic text-base text-[var(--led-text3)]">
                      <CalendarClock size={16} aria-hidden /> {c.d}
                    </em>
                  </div>
                </li>
              ))}
            </ul>
          </aside>
        </div>

        {/* Live Captions */}
        <section
          aria-live="polite"
          className="mx-10 mb-4 rounded-2xl border border-[var(--led-text4)]/20 bg-[var(--led-mid)] px-8 py-5 text-center"
        >
          <p
            key={opening && !live.confidential ? "cap" : "note"}
            translate={opening && !live.confidential ? "no" : undefined}
            className="text-2xl font-medium text-[var(--led-text)]"
          >
            {live.confidential
              ? "Captions paused — confidential discussion"
              : opening
                ? (captions[cap]?.[0] ?? item.title)
                : `Now discussing: ${item.title}`}
          </p>
          {!live.confidential && opening && (
            <p lang="hi" className="mt-1.5 text-xl text-[var(--led-text2)]">
              {captions[cap]?.[1] ?? ""}
            </p>
          )}
        </section>

        {/* Up Next Footer */}
        <footer className="flex h-20 items-center gap-4 border-t border-[var(--led-text4)]/25 bg-[var(--led-mid)] px-12 text-2xl text-[var(--led-text2)]">
          <span className="font-semibold uppercase tracking-wider text-[var(--led-accent-soft)]">Up next</span>
          <ChevronRight size={26} aria-hidden />
          {next ? (
            <span className="truncate">
              <strong className="text-[var(--led-text)]">
                Item {next.no} — {deptById(next.dept).name}
              </strong>{" "}
              · {next.title}
            </span>
          ) : (
            <span>Closing remarks</span>
          )}
        </footer>
      </div>
    </Stage>
  );
}
