"use client";

import { usePortal } from "@/providers/PortalProvider";
import type { DepartmentItem } from "@/types/portal";
import Tap from "@/components/ui/Tap";
import { useState } from "react";
import { Pause, Play } from "@/components/icons";
import { useToast } from "@/providers/ToastProvider";
import { StatusChip } from "@/components/ui/Chips";
import s from "@/features/mobile/mobile.module.css";
import { TopBar, type Go } from "@/features/mobile/shared";

export default function AgendaScreen({ items, go }: { items: DepartmentItem[]; go: Go }) {
  const { next, agenda, deptById } = usePortal();
  const toast = useToast();
  const [playing, setPlaying] = useState<string | null>(null);
  const mine = items.filter((x) => x.agendaNo <= 19);
  const others = agenda.filter((a) => a.dept !== "revenue").slice(0, 4);
  return (
    <>
      <TopBar title={`Agenda · #${next.no}`} />
      <div className={s.body}>
        <div className={s.meetingFlat}>
          <span className="strong">
            {next.day}, {next.date} · {next.time}
          </span>
          <span className="caption muted">
            {next.venue} · VC: {next.vc}
          </span>
        </div>
        <div className={s.sectionHead}>
          <h3>Your department · {mine.length} items</h3>
        </div>
        <ul className={s.agendaList}>
          {mine.map((it) => (
            <li key={it.id}>
              <Tap className={s.agendaMain} onClick={() => go("detail", it.id)}>
                <span className={s.agendaNo}>{it.agendaNo}</span>
                <span className="stack g4 grow">
                  <span className={s.itemTitle}>{it.title}</span>
                  <span className="row g8">
                    <StatusChip status={it.status} size="s" />
                    {it.updated ? <span className="caption c-completed">Update sent</span> : <span className="caption c-due">Update pending</span>}
                  </span>
                </span>
              </Tap>
              <Tap
                className={playing === it.id ? s.playOn : s.play}
                onClick={() => {
                  setPlaying(playing === it.id ? null : it.id);
                  if (playing !== it.id) toast(`Playing Chair's instruction from ${it.source} at ${it.clip}`, "info");
                }}
              >
                {playing === it.id ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}
                {playing === it.id ? "Playing…" : "Play last instruction"}
              </Tap>
            </li>
          ))}
        </ul>
        <div className={s.sectionHead}>
          <h3>Other departments</h3>
        </div>
        <ul className={s.agendaList}>
          {others.map((a) => (
            <li key={a.no} className={s.agendaMuted}>
              <span className={s.agendaNo}>{a.no}</span>
              <span className="stack g4">
                <span className="body-m">{a.title}</span>
                <span className="caption muted">{deptById(a.dept).name}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
