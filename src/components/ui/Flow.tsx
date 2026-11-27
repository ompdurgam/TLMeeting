"use client";

import Tap from "./Tap";
import { useEffect, useState } from "react";
import { Check, Pause, Play, type AppIcon } from "@/components/icons";
import { usePortal } from "@/providers/PortalProvider";
import s from "./Flow.module.css";

/* ---------- Escalation ladder (Officer → HoD → Secretary → Chair) ---------- */
const thresholds = ["At deadline", "+3 days", "+7 days", "+15 days"];
export function EscalationLadder({ level }: { level: number }) {
  const { ladder: escalationLevels } = usePortal().office;
  return (
    <ol className={s.ladder} aria-label={`Escalation level ${level} of 4`}>
      {escalationLevels.map((l, i) => {
        const n = i + 1;
        const state = n < level ? "past" : n === level ? "now" : "next";
        return (
          <li key={l} className={s[`l_${state}`]} aria-current={state === "now" ? "step" : undefined}>
            <span className={s.lDot}>{state === "past" ? <Check size={12} aria-hidden /> : n}</span>
            <span className="stack">
              <span className={s.lName}>
                L{n} · {l}
              </span>
              <span className="caption muted">{thresholds[i]}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- Activity timeline ---------- */
export type TimelineEvent = {
  icon: AppIcon;
  tone?: "primary" | "completed" | "overdue" | "escalated" | "due" | "ai";
  title: React.ReactNode;
  actor?: string;
  time: string;
  body?: React.ReactNode;
};
export function Timeline({ events }: { events: TimelineEvent[] }) {
  return (
    <ol className={s.timeline}>
      {events.map((e, i) => (
        <li key={i}>
          <span className={`${s.tIcon} ${s[`t_${e.tone ?? "primary"}`]}`}>
            <e.icon size={16} aria-hidden />
          </span>
          <div className="stack g4 grow" style={{ minWidth: 0 }}>
            <div className="row between g8 wrap">
              <span className="body-m strong">{e.title}</span>
              <span className="caption faint">{e.time}</span>
            </div>
            {e.actor && <span className="caption muted">{e.actor}</span>}
            {e.body && <div className="body-m">{e.body}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ---------- Audio player with chapter markers ---------- */
const toSec = (t: string) => t.split(":").map(Number).reduce((a, b) => a * 60 + b, 0);
const fmtTime = (sec: number) =>
  [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), Math.floor(sec % 60)].map((n) => String(n).padStart(2, "0")).join(":");

export function AudioPlayer({
  duration,
  position,
  onSeek,
  chapters = [],
}: {
  duration: string;
  position: number;
  onSeek: (sec: number) => void;
  chapters?: { at: string; label: string }[];
}) {
  const total = toSec(duration);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => onSeek(Math.min(total, position + speed)), 1000);
    return () => clearInterval(id);
  }, [playing, position, speed, total, onSeek]);

  return (
    <div className={s.player}>
      <Tap className={s.playBtn} onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Play"}>
        {playing ? <Pause size={18} /> : <Play size={18} />}
      </Tap>
      <div className="stack g4 grow">
        <div className={s.track}>
          <input
            type="range"
            min={0}
            max={total}
            value={position}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Seek recording"
            style={{ ["--p" as string]: `${(position / total) * 100}%` }}
          />
          {chapters.map((c) => (
            <Tap
              key={c.at}
              className={s.chapter}
              style={{ left: `${(toSec(c.at) / total) * 100}%` }}
              title={c.label}
              aria-label={`Jump to ${c.label}`}
              onClick={() => onSeek(toSec(c.at))}
            />
          ))}
        </div>
        <div className="row between caption muted">
          <span className="mono">{fmtTime(position)}</span>
          <span className="mono">{duration}</span>
        </div>
      </div>
      <Tap className={s.speed} onClick={() => setSpeed(speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1)} aria-label="Playback speed">
        {speed}×
      </Tap>
    </div>
  );
}
export { toSec };
