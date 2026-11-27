"use client";

import { usePortal } from "@/providers/PortalProvider";
import type { DepartmentItem } from "@/types/portal";
import MuiButton from "@mui/material/Button";
import { CalendarPlus, Send } from "@/components/icons";
import { StatusChip } from "@/components/ui/Chips";
import s from "@/features/mobile/mobile.module.css";
import { daysText, daysTone, TopBar, type Go } from "@/features/mobile/shared";

export default function DetailScreen({ item, back, go }: { item: DepartmentItem; back: () => void; go: Go }) {
  const { next, person } = usePortal();
  return (
    <>
      <TopBar title={item.id} back={back} />
      <div className={s.body}>
        <div className="stack g8">
          <span className="row g8">
            <StatusChip status={item.status} size="s" />
            <span className={`${s.days} ${daysTone(item.daysLeft)}`}>{daysText(item.daysLeft)}</span>
          </span>
          <h2 className={s.detailTitle}>{item.title}</h2>
        </div>
        <div className={s.quote}>
          <span className="caption muted">Chair&apos;s instruction · {item.source}</span>
          <p>“{item.instruction}”</p>
        </div>
        <dl className={s.facts}>
          <div>
            <dt>Deadline</dt>
            <dd>{item.deadline}</dd>
          </div>
          <div>
            <dt>File no.</dt>
            <dd className="mono">{item.fileNo}</dd>
          </div>
          <div>
            <dt>Agenda item</dt>
            <dd>
              {item.agendaNo} · Meeting #{next.no}
            </dd>
          </div>
          <div>
            <dt>Responsible</dt>
            <dd>{person.name}</dd>
          </div>
        </dl>
        {item.remark && (
          <div className={s.lastUpdate}>
            <span className="caption muted">Last update</span>
            <p className="body-m">{item.remark}</p>
          </div>
        )}
        <div className={s.timeline}>
          <span className="caption muted">History</span>
          <ol>
            <li>Assigned at TL Meeting {item.source}</li>
            {item.updated && <li>Update submitted</li>}
          </ol>
        </div>
      </div>
      <div className={s.sticky}>
        <MuiButton variant="outlined" className={s.secondary} onClick={() => go("extension")}>
          <CalendarPlus size={18} aria-hidden /> Extension
        </MuiButton>
        <MuiButton variant="contained" className={s.primary} onClick={() => go("update")}>
          <Send size={18} aria-hidden /> Update status
        </MuiButton>
      </div>
    </>
  );
}
