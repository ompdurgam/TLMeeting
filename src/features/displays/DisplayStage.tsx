"use client";

import type { AgendaItem } from "@/types/portal";
import { useEffect, useState } from "react";
import { Emblem } from "@/components/layout/Shell";

/** Renders a fixed 1920×1080 canvas scaled to fit the window (for LED walls and lounge TVs). */
export default function Stage({ children, label }: { children: React.ReactNode; label: string }) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return (
    <div
      aria-label={label}
      className="fixed inset-0 flex items-center justify-center overflow-hidden bg-[var(--led-backdrop)]"
    >
      <div
        className="h-[1080px] w-[1920px] shrink-0 origin-center overflow-hidden bg-[var(--led-base)] text-[var(--led-text)]"
        style={{ transform: `scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}

/** The strip along the top: emblem and title, with the clock at the right. */
export function Band({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const clock = useClock();
  return (
    <header className="flex h-28 items-center justify-between border-b border-[var(--led-text4)]/25 bg-[var(--led-mid)] px-12">
      <div className="flex items-center gap-5">
        <Emblem size={64} />
        <div className="flex flex-col">
          <span className="text-3xl font-bold tracking-tight text-[var(--led-text)]">{title}</span>
          <span className="text-xl text-[var(--led-text2)]">{subtitle}</span>
        </div>
      </div>
      <div className="flex items-center gap-8">
        {children}
        <span className="font-mono text-3xl font-bold tabular-nums text-[var(--led-text)]">{clock}</span>
      </div>
    </header>
  );
}

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now
    ? now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }).toUpperCase()
    : "11:52:08 AM";
}

export const NO_ITEM: AgendaItem = {
  no: 1,
  title: "The agenda is not set yet",
  dept: "",
  minutes: 5,
  status: "Upcoming",
  source: "Manual",
};
