"use client";

import { ArrowDown, ArrowUp, Minus } from "@/components/icons";

export default function RankTrend({ n }: { n: number }) {
  if (n === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-t3 tabular-nums" title="No change in rank">
        <Minus size={14} aria-hidden /> 0<span className="sr-only"> no change in rank</span>
      </span>
    );
  }
  const up = n > 0;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
        up ? "text-st-completed" : "text-st-overdue"
      }`}
      title={`${Math.abs(n)} places ${up ? "up" : "down"}`}
    >
      {up ? <ArrowUp size={14} aria-hidden /> : <ArrowDown size={14} aria-hidden />}
      {Math.abs(n)}
      <span className="sr-only"> places {up ? "up" : "down"} since last meeting</span>
    </span>
  );
}
