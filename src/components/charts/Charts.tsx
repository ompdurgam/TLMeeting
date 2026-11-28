"use client";

import Link from "@/components/ui/AppLink";
import { useState } from "react";
import { Table2, BarChart3 } from "@/components/icons";
import s from "./Charts.module.css";

/* Every chart offers an accessible "View data table" alternative (spec C24). */
function ChartFrame({
  title,
  table,
  children,
  legend,
}: {
  title: string;
  table: { head: string[]; rows: (string | number)[][] };
  children: React.ReactNode;
  legend?: { label: string; color: string }[];
}) {
  const [asTable, setAsTable] = useState(false);
  return (
    <div className="stack g12">
      <div className="row between g8 wrap">
        {legend ? (
          <ul className={s.legend}>
            {legend.map((l) => (
              <li key={l.label}>
                <span style={{ background: l.color }} aria-hidden />
                {l.label}
              </li>
            ))}
          </ul>
        ) : (
          <span />
        )}
        <button className={s.toggle} onClick={() => setAsTable((v) => !v)} aria-pressed={asTable}>
          {asTable ? <BarChart3 size={14} aria-hidden /> : <Table2 size={14} aria-hidden />}
          {asTable ? "View chart" : "View data table"}
        </button>
      </div>
      {asTable ? (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr>
                {table.head.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </div>
  );
}

/* ---------- Horizontal stacked bar ---------- */
export function StackedBars({
  title,
  rows,
  series,
  hrefFor,
}: {
  title: string;
  rows: { label: string; values: number[] }[];
  series: { label: string; color: string }[];
  hrefFor?: (row: string, series: string) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.values.reduce((a, b) => a + b, 0)));
  return (
    <ChartFrame
      title={title}
      legend={series}
      table={{ head: ["Department", ...series.map((x) => x.label)], rows: rows.map((r) => [r.label, ...r.values]) }}
    >
      <div className={s.bars} role="group" aria-label={title}>
        {rows.map((r) => (
          <div key={r.label} className={s.barRow}>
            <span className={s.barLabel} title={r.label}>
              {r.label}
            </span>
            <div className={s.barTrack}>
              {r.values.map((v, i) => {
                if (v <= 0) return null;
                const width = `${(v / max) * 100}%`;
                const label = `${r.label} · ${series[i].label}: ${v}`;
                const text = v / max > 0.1 ? v : "";
                return hrefFor ? (
                  <Link
                    key={i}
                    href={hrefFor(r.label, series[i].label)}
                    className={s.seg}
                    style={{ width, background: series[i].color }}
                    title={label}
                    aria-label={label}
                  >
                    {text}
                  </Link>
                ) : (
                  <span key={i} className={s.seg} style={{ width, background: series[i].color }} title={label}>
                    {text}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </ChartFrame>
  );
}

/* ---------- Heat map: departments × ageing buckets ---------- */
export function HeatMap({
  title,
  rows,
  cols,
}: {
  title: string;
  rows: { label: string; values: number[] }[];
  cols: string[];
}) {
  const max = Math.max(1, ...rows.flatMap((r) => r.values));
  const shade = (v: number) => {
    const t = v / max;
    return `color-mix(in srgb, var(--st-overdue) ${Math.round(6 + t * 38)}%, var(--bg-surface))`;
  };
  return (
    <ChartFrame title={title} table={{ head: ["Department", ...cols], rows: rows.map((r) => [r.label, ...r.values]) }}>
      <div className={s.heat} role="img" aria-label={title} style={{ gridTemplateColumns: `minmax(0, 1.4fr) repeat(${cols.length}, minmax(0, 1fr))` }}>
        <span />
        {cols.map((c) => (
          <span key={c} className={s.heatHead}>
            {c}
          </span>
        ))}
        {rows.map((r) => (
          <div key={r.label} style={{ display: "contents" }}>
            <span className={s.heatLabel} title={r.label}>
              {r.label}
            </span>
            {r.values.map((v, i) => (
              <span
                key={i}
                className={s.heatCell}
                style={{ background: shade(v), color: "var(--text-1)" }}
                title={`${r.label} · ${cols[i]} days: ${v}`}
              >
                {v}
              </span>
            ))}
          </div>
        ))}
      </div>
    </ChartFrame>
  );
}

/* ---------- Line chart (multi-series) ---------- */
export function LineChart({
  title,
  labels,
  series,
  height = 230,
}: {
  title: string;
  labels: string[];
  series: { label: string; color: string; data: number[] }[];
  height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 360;
  const H = height;
  const pad = { l: 34, r: 14, t: 10, b: 24 };
  const all = series.flatMap((x) => x.data);
  const peak = Math.max(...all);
  const step = peak > 100 ? 100 : peak > 20 ? 20 : 10;
  const max = Math.ceil(peak / step) * step;
  const x = (i: number) => pad.l + (i / (labels.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const ticks = [0, max / 2, max];

  return (
    <ChartFrame
      title={title}
      legend={series.map((x) => ({ label: x.label, color: x.color }))}
      table={{ head: ["Meeting", ...series.map((x) => x.label)], rows: labels.map((l, i) => [l, ...series.map((x) => x.data[i])]) }}
    >
      <div className={s.lineWrap}>
        <svg viewBox={`0 0 ${W} ${H}`} className={s.line} role="img" aria-label={title} onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className={s.grid} />
              <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className={s.axis}>
                {t}
              </text>
            </g>
          ))}
          {labels.map((l, i) =>
            i % 2 === 1 || labels.length <= 6 ? (
              <text key={l} x={x(i)} y={H - 6} textAnchor="middle" className={s.axis}>
                {l}
              </text>
            ) : null,
          )}
          {series.map((sr) => (
            <g key={sr.label}>
              <polyline
                fill="none"
                stroke={sr.color}
                strokeWidth={2.25}
                strokeLinejoin="round"
                strokeLinecap="round"
                points={sr.data.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
              />
              {sr.data.map((v, i) => (
                <circle key={i} cx={x(i)} cy={y(v)} r={hover === i ? 4.5 : 2.5} fill={sr.color} />
              ))}
            </g>
          ))}
          {labels.map((_, i) => (
            <rect
              key={i}
              x={x(i) - (W - pad.l - pad.r) / labels.length / 2}
              y={pad.t}
              width={(W - pad.l - pad.r) / labels.length}
              height={H - pad.t - pad.b}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          ))}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} className={s.hoverLine} />}
        </svg>
        {hover !== null && (
          <div
            className={s.tooltip}
            // Shift by the same fraction as the point's position so the tooltip never leaves the chart
            style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(-${(x(hover) / W) * 100}%)` }}
          >
            <strong>Meeting {labels[hover]}</strong>
            {series.map((sr) => (
              <span key={sr.label}>
                <i style={{ background: sr.color }} />
                {sr.label}: {sr.data[hover]}
              </span>
            ))}
          </div>
        )}
      </div>
    </ChartFrame>
  );
}

const indexColor = (value: number) => (value >= 80 ? "var(--st-completed-fill)" : value >= 65 ? "var(--st-due-fill)" : "var(--st-overdue-fill)");

/* ---------- Performance index gauge (0–100 semicircle) ---------- */
export function Gauge({ value, size = 120, label }: { value: number; size?: number; label?: string }) {
  const r = 42;
  const c = Math.PI * r;
  const color = indexColor(value);
  return (
    <div className={s.gauge} style={{ width: size }} role="img" aria-label={`${label ?? "Performance index"} ${value} of 100`}>
      <svg viewBox="0 0 100 56" width={size} height={size * 0.56}>
        <path d="M8 50 A42 42 0 0 1 92 50" fill="none" stroke="var(--bg-sunken)" strokeWidth={9} strokeLinecap="round" />
        <path
          d="M8 50 A42 42 0 0 1 92 50"
          fill="none"
          stroke={color}
          strokeWidth={9}
          strokeLinecap="round"
          strokeDasharray={`${(value / 100) * c} ${c}`}
        />
      </svg>
      <span className={s.gaugeValue} style={{ fontSize: size * 0.2 }}>
        {value}
      </span>
    </div>
  );
}

/** Inline mini gauge bar for tables */
export function MiniIndex({ value }: { value: number }) {
  const color = indexColor(value);
  return (
    <span className={s.mini} aria-label={`Index ${value}`}>
      <span className={s.miniTrack}>
        <span style={{ width: `${value}%`, background: color }} />
      </span>
      <strong>{value}</strong>
    </span>
  );
}
