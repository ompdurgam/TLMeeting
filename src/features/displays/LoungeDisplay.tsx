"use client";

import { useLiveSession, usePortal } from "@/providers/PortalProvider";
import { Megaphone } from "@/components/icons";
import { to12Hour, to24Hour } from "@/lib/dates";
import Stage, { Band, NO_ITEM } from "./DisplayStage";

export default function LoungeDisplay() {
  const { office, next: meeting, agenda, agendaTotal, isState, deptById } = usePortal();
  const live = useLiveSession();
  const item = agenda.find((a) => a.no === live.item) ?? agenda[0] ?? NO_ITEM;
  const queue = agenda.filter((a) => a.no > item.no).slice(0, 6);

  const eta = queue.map((q) => {
    const [h, m] = to24Hour(meeting.time).split(":").map(Number);
    const at = h * 60 + m + agenda.filter((a) => a.no < q.no).reduce((n, a) => n + a.minutes, 0);
    return `~${to12Hour(`${String(Math.floor(at / 60) % 24).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`)}`;
  });

  return (
    <Stage label="Waiting lounge display">
      <div className="flex h-full flex-col">
        <Band title={`${office.meetingName} · ${meeting.date}`} subtitle={`Waiting lounge · ${meeting.venue}`}>
          <span className="text-2xl font-semibold text-[var(--led-accent-soft)]">{`${item.no} of ${agendaTotal} items`}</span>
        </Band>

        <section className="flex flex-col gap-3 border-b border-[var(--led-text4)]/20 bg-[var(--led-mid)]/60 px-12 py-8">
          <span className="text-xl font-bold uppercase tracking-widest text-[var(--led-accent)]">Now discussing</span>
          <h1 className="text-5xl font-bold text-[var(--led-text)]">
            Item {item.no} — {item.dept ? deptById(item.dept).name : ""}
          </h1>
          <p className="text-2xl text-[var(--led-text2)]">{item.title}</p>
          <div className="mt-2 h-3 w-full max-w-[900px] overflow-hidden rounded-full bg-[var(--led-text4)]/25">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${(item.no / agendaTotal) * 100}%`, background: "var(--led-accent)" }}
            />
          </div>
        </section>

        <section className="flex-1 px-12 py-6 overflow-hidden">
          <table className="w-full text-left">
            <thead className="border-b border-[var(--led-text4)]/25 text-lg font-bold uppercase tracking-wider text-[var(--led-text3)]">
              <tr>
                <th className="py-3 pr-6">Item</th>
                <th className="py-3 pr-6">Department</th>
                <th className="py-3 pr-6">Topic</th>
                <th className="py-3 text-right">Estimated start</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--led-text4)]/15 text-2xl">
              {queue.map((a, i) => (
                <tr key={a.no} className={i === 0 ? "bg-[var(--led-accent)]/15 font-semibold" : ""}>
                  <td className="py-4 pr-6 font-mono text-[var(--led-accent-soft)]">{a.no}</td>
                  <td className="py-4 pr-6 text-[var(--led-text)]">{deptById(a.dept).name}</td>
                  <td className="py-4 pr-6 text-[var(--led-text2)]">{a.title}</td>
                  <td className="py-4 text-right font-mono text-[var(--led-text)]">{eta[i]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <footer className="flex h-20 items-center gap-6 border-t border-[var(--led-text4)]/25 bg-[var(--led-mid)] px-12 text-2xl">
          <span className="inline-flex shrink-0 items-center gap-2.5 rounded-lg bg-[var(--led-accent)] px-4 py-1.5 font-bold text-[var(--led-base)]">
            <Megaphone size={24} aria-hidden /> Notice
          </span>
          <div className="flex-1 overflow-hidden whitespace-nowrap text-[var(--led-text2)]">
            <span>
              {isState
                ? "Officers of Public Works please be ready. · School Education: joint inspection report to be presented at Item 9. · Please keep mobile phones on silent."
                : "Officers for the next item please be ready. · Please keep mobile phones on silent."}
            </span>
          </div>
        </footer>
      </div>
    </Stage>
  );
}
