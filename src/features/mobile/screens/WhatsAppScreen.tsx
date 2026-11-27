"use client";

import { usePortal } from "@/providers/PortalProvider";
import Tap from "@/components/ui/Tap";
import { Check } from "@/components/icons";
import s from "@/features/mobile/mobile.module.css";
import { type Screen } from "@/features/mobile/shared";

export default function WhatsAppScreen({ onOpen }: { onOpen: (s: Screen) => void }) {
  const { person, office, next, departmentItems, actionPoints, content } = usePortal();
  const late = actionPoints.find((a) => a.id === content.mobileMessage?.actionPoint);
  return (
    <div className={s.wa}>
      <header className={s.waTop}>
        <span className={s.waAvatar} aria-hidden>
          <Check size={16} />
        </span>
        <span className="stack">
          <strong>Secretariat [State] · Official</strong>
          <span className={s.waSub}>Verified business account</span>
        </span>
      </header>
      <div className={s.waChat}>
        <span className={s.waDay}>Today</span>
        <div className={s.waBubble}>
          {`Namaskar ${person.name}, ${office.meetingName} chaired by the ${office.designation} is on ${next.date}, ${next.time} at ${next.venue} / ${next.vc}. Your department has ${departmentItems.length} agenda items. Please submit status updates before ${next.cutoff}.`}
          <span className={s.waTime}>09:00</span>
        </div>
        <div className={s.waBtns}>
          <Tap onClick={() => onOpen("agenda")}>View my agenda</Tap>
          <Tap onClick={() => onOpen("actions")}>Update status</Tap>
        </div>
        <div className={s.waBubble}>
          {late && `Escalation Level ${late.escalation}: Action point ${late.id} is ${-late.daysLeft} days overdue. Copied to HoD. Please update immediately.`}
          <span className={s.waTime}>09:05</span>
        </div>
        <div className={s.waBtns}>
          <Tap onClick={() => onOpen("actions")}>Update now</Tap>
        </div>
      </div>
      <p className={s.waHint}>Tapping a button opens the TL app (signed in with Parichay).</p>
    </div>
  );
}
