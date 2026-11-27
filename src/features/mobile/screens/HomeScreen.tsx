"use client";

import { usePortal } from "@/providers/PortalProvider";
import type { DepartmentItem } from "@/types/portal";
import MuiIconButton from "@mui/material/IconButton";
import MuiButton from "@mui/material/Button";
import Fab from "@mui/material/Fab";
import Tap from "@/components/ui/Tap";
import { Bell, Mic } from "@/components/icons";
import s from "@/features/mobile/mobile.module.css";
import { ItemCard, TopBar, type Go } from "@/features/mobile/shared";

export default function HomeScreen({ items, go }: { items: DepartmentItem[]; go: Go }) {
  const { next, deptById, person, dept } = usePortal();
  const overdue = items.filter((x) => x.daysLeft < 0 && x.status !== "Completed");
  const dueSoon = items.filter((x) => x.daysLeft >= 0 && x.daysLeft <= 3 && x.status !== "Completed");
  const dueWeek = items.filter((x) => x.daysLeft >= 0 && x.daysLeft <= 7 && x.status !== "Completed");
  const completed = items.filter((x) => x.status === "Completed").length + 14;
  const pending = items.filter((x) => !x.updated).length;
  return (
    <>
      <TopBar title="Home" action={<MuiIconButton color="inherit" onClick={() => go("alerts")} aria-label="Notifications"><Bell size={22} /></MuiIconButton>} />
      <div className={s.body}>
        <div>
          <span className="caption muted">Good morning</span>
          <h2 className={s.hello}>{person.name}</h2>
          <span className="caption muted">Secretary · {deptById(dept ?? "").name}</span>
        </div>
        <Tap className={s.meeting} onClick={() => go("agenda")}>
          <span className={s.meetingLabel}>Next TL meeting · #{next.no}</span>
          <span className={s.meetingDate}>
            {next.day}, {next.date}
          </span>
          <span className={s.meetingMeta}>
            {next.time} · {next.venue}
          </span>
          <span className={s.meetingCountdown}>Starts {next.countdown}</span>
        </Tap>
        <div className={s.stats}>
          <Tap onClick={() => go("actions")}>
            <strong className="c-overdue">{overdue.length}</strong>
            <span>Overdue</span>
          </Tap>
          <Tap onClick={() => go("actions")}>
            <strong className="c-due">{dueWeek.length}</strong>
            <span>Due this week</span>
          </Tap>
          <Tap onClick={() => go("actions")}>
            <strong className="c-completed">{completed}</strong>
            <span>Completed</span>
          </Tap>
        </div>
        {pending > 0 && (
          <div className={s.banner}>
            <strong>{pending} updates pending</strong>
            <span>Submit before {next.cutoff}.</span>
          </div>
        )}
        <div className={s.sectionHead}>
          <h3>My items needing update</h3>
          <MuiButton variant="text" className={s.link} onClick={() => go("actions")}>
            See all
          </MuiButton>
        </div>
        <div className="stack g8">
          {[...overdue, ...dueSoon].slice(0, 3).map((it) => (
            <ItemCard key={it.id} it={it} onClick={() => go("detail", it.id)} />
          ))}
        </div>
      </div>
      <Fab color="secondary" className={s.fab} onClick={() => go("voice", (overdue[0] ?? items[0]).id)} aria-label="Voice update">
        <Mic size={24} />
      </Fab>
    </>
  );
}
