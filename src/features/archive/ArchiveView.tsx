"use client";

import { useActionPoints, usePortal } from "@/providers/PortalProvider";
import Link from "@/components/ui/AppLink";
import { useEffect, useMemo, useState } from "react";
import { Play, Search, SearchX } from "@/components/icons";
import { Card, EmptyState, PageHeader } from "@/components/ui/Card";
import { MeetingStatusChip, StatusChip } from "@/components/ui/Chips";
import { usePrefs } from "@/providers/PreferencesProvider";
import ActionPointDrawer from "@/components/records/ActionPointDrawer";
import { searchable } from "@/i18n/translate";

function Highlight({ text, q }: { text: string; q: string }) {
  const { lang } = usePrefs();
  if (!q || lang === "hi") return <>{text}</>;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-st-due-bg px-0.5 text-t1">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

export default function Archive() {
  const { meetings, snippets, deptById } = usePortal();
  const [q, setQ] = useState("");
  const [chair, setChair] = useState("All chairs");
  const [speaker, setSpeaker] = useState("All speakers");
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("q");
    if (v) setQ(v);
  }, []);

  const points = useActionPoints();
  const term = q.trim().toLowerCase();
  const past = meetings
    .filter((m) => m.status !== "Agenda Published" && m.status !== "Scheduled")
    .filter((m) => chair === "All chairs" || m.chair === chair);
  const hits = useMemo(
    () =>
      term.length > 1
        ? snippets.filter(
            (x) =>
              (speaker === "All speakers" || x.speaker === speaker) &&
              `${searchable(x.text)} ${searchable(x.speaker)} #${meetings.find((m) => m.id === x.meeting)?.no}`
                .toLowerCase()
                .includes(term),
          )
        : [],
    [term, speaker, meetings, snippets],
  );
  const apHits =
    term.length > 1
      ? points
          .filter((a) =>
            `${a.id} ${searchable(a.title)} ${a.fileNo} ${searchable(deptById(a.dept).name)} ${searchable(a.officer.name)}`
              .toLowerCase()
              .includes(term),
          )
          .slice(0, 8)
      : [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Meeting Archive"
        description="Every past TL meeting — proceedings, recordings and full transcripts, searchable."
      />

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-bd bg-surface p-4 shadow-xs">
        <div className="relative flex items-center">
          <Search size={18} className="pointer-events-none absolute left-3.5 text-t3" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search meeting no., department, officer, file no., action point or any spoken words…"
            aria-label="Search the archive"
            className="h-11 w-full rounded-xl border border-bd-strong bg-canvas pl-10 pr-4 text-sm text-t1 placeholder:text-t3 focus:border-primary-600 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary-500/20"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Chair"
            value={chair}
            onChange={(e) => setChair(e.target.value)}
            className="h-9 rounded-lg border border-bd-strong bg-surface px-3 text-xs font-medium text-t1 cursor-pointer"
          >
            {["All chairs", ...Array.from(new Set(meetings.map((x) => x.chair)))].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            aria-label="Speaker"
            value={speaker}
            onChange={(e) => setSpeaker(e.target.value)}
            className="h-9 rounded-lg border border-bd-strong bg-surface px-3 text-xs font-medium text-t1 cursor-pointer"
          >
            {["All speakers", ...Array.from(new Set(snippets.map((x) => x.speaker)))].map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>
        </div>
      </div>

      {apHits.length > 0 && (
        <Card pad={false} title={`${apHits.length} matching action points and files`}>
          <ul className="divide-y divide-bd">
            {apHits.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => setOpen(a.id)}
                  className="flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-subtle/60 transition-colors cursor-pointer"
                >
                  <span className="shrink-0 rounded-md bg-sunken px-2 py-1 font-mono text-xs font-semibold text-primary-700">
                    {a.id}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-semibold text-t1 truncate">{a.title}</span>
                    <span className="text-xs text-t2">
                      {deptById(a.dept).name} · {a.fileNo}
                    </span>
                  </div>
                  <StatusChip status={a.status} size="s" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <ActionPointDrawer id={open} onClose={() => setOpen(null)} />

      {q.trim().length > 1 && (
        <Card title={`${hits.length} matches in transcripts`} subtitle={`for “${q}”`}>
          {hits.length === 0 ? (
            <EmptyState icon={SearchX} title="No matches" text="Try a shorter phrase or a department name." />
          ) : (
            <ul className="divide-y divide-bd">
              {hits.map((h) => {
                const m = meetings.find((x) => x.id === h.meeting)!;
                return (
                  <li key={h.meeting + h.ts}>
                    <Link
                      href={`/meetings/${h.meeting}?tab=transcript&t=${h.ts}`}
                      className="flex items-start gap-3 py-3 first:pt-0 last:pb-0 hover:bg-subtle/40 rounded-lg px-2 transition-colors"
                    >
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-primary-50 px-2 py-1 font-mono text-xs font-semibold text-primary-700">
                        <Play size={11} aria-hidden /> {h.ts}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="text-xs text-t2">
                          #{m.no} · {m.title} · {m.date} · {h.speaker}
                        </span>
                        <span className="text-sm text-t1">
                          “<Highlight text={h.text} q={q} />”
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}

      <Card pad={false} title="Past meetings">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-t2">
              <tr>
                <th className="px-4 py-3">Meeting</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Chair</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3 text-right">Decisions</th>
                <th className="px-4 py-3 text-right">Action points</th>
                <th className="px-4 py-3">Proceedings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bd">
              {past.map((m) => (
                <tr key={m.id} className="hover:bg-subtle/60 transition-colors">
                  <td className="px-4 py-3">
                    <Link href={`/meetings/${m.id}`} className="font-semibold text-primary-600 hover:underline">
                      #{m.no} · {m.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums text-t1">{m.date}</td>
                  <td className="px-4 py-3 text-t1">{m.chair}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-t2">2 h 14 min</td>
                  <td className="px-4 py-3 text-right tabular-nums text-t1">{Math.round(m.actionPoints / 4)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-t1">{m.actionPoints}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <MeetingStatusChip status={m.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {past.length === 0 && (
          <EmptyState icon={SearchX} title="No meetings match" text="Change the Chair, year or search." />
        )}
      </Card>
    </div>
  );
}
