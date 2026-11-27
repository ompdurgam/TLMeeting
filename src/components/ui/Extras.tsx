import type { Delivery } from "@/types/portal";
import Tap from "./Tap";
import { AlertTriangle, Check, CheckCheck, Mail, MessageCircle, MessageSquare, Monitor, PhoneCall, type AppIcon } from "@/components/icons";
import s from "./Extras.module.css";

/* ---------- Horizontal stepper ---------- */
export function Stepper({
  steps,
  current,
  onSelect,
  times,
}: {
  steps: string[];
  current: number;
  onSelect?: (i: number) => void;
  times?: (string | undefined)[];
}) {
  return (
    <ol className={s.stepper}>
      {steps.map((label, i) => {
        const state = i < current ? "done" : i === current ? "current" : "upcoming";
        const inner = (
          <>
            <span className={s.stepDot} aria-hidden>
              {state === "done" ? <Check size={14} /> : i + 1}
            </span>
            <span className="stack">
              <span className={s.stepLabel}>{label}</span>
              {times?.[i] && <span className="caption muted">{times[i]}</span>}
            </span>
          </>
        );
        return (
          <li key={label} className={`${s.step} ${s[state]}`} aria-current={state === "current" ? "step" : undefined}>
            {onSelect && state === "done" ? (
              <Tap className={s.stepBtn} onClick={() => onSelect(i)}>
                {inner}
              </Tap>
            ) : (
              <span className={s.stepBtn}>{inner}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- Channel icon ---------- */
const channelIcons: Record<string, AppIcon> = {
  WhatsApp: MessageCircle,
  SMS: MessageSquare,
  Portal: Monitor,
  Email: Mail,
  IVR: PhoneCall,
};
export function Channel({ name }: { name: string }) {
  const Icon = channelIcons[name] ?? Monitor;
  return (
    <span className={`${s.channel} ${s[`ch_${name}`] ?? ""}`}>
      <Icon size={14} aria-hidden /> {name}
    </span>
  );
}

/* ---------- Delivery status (Sent ✓, Delivered ✓✓, Read ✓✓ blue, Failed ⚠) ---------- */
export function DeliveryStatus({ status }: { status: Delivery }) {
  if (status === "Failed")
    return (
      <span className={`${s.delivery} c-overdue`}>
        <AlertTriangle size={14} aria-hidden /> Failed
      </span>
    );
  if (status === "Sent")
    return (
      <span className={`${s.delivery} muted`}>
        <Check size={14} aria-hidden /> Sent
      </span>
    );
  return (
    <span className={`${s.delivery} ${status === "Read" ? s.read : "muted"}`}>
      <CheckCheck size={14} aria-hidden /> {status}
    </span>
  );
}

/* ---------- WhatsApp phone-style preview ---------- */
export function WhatsAppPreview({ text, buttons, time = "09:00", title = "Secretariat [State] · Official" }: { text: React.ReactNode; buttons?: string[]; time?: string; title?: string }) {
  return (
    <div className={s.phone} aria-label="WhatsApp message preview">
      <div className={s.phoneBar}>
        <span className={s.waAvatar} aria-hidden>
          ✓
        </span>
        <span className="stack">
          <span className={s.waName}>{title}</span>
          <span className={s.waSub}>Verified business account</span>
        </span>
      </div>
      <div className={s.chat}>
        <div className={s.bubble}>
          <div className={s.bubbleText}>{text}</div>
          <span className={s.bubbleTime}>{time}</span>
        </div>
        {buttons && (
          <div className={s.waButtons}>
            {buttons.map((b) => (
              <span key={b}>{b}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Tile for department submission tracker ---------- */
export function StateDot({ state }: { state: "Submitted" | "Partial" | "Not submitted" }) {
  const cls = state === "Submitted" ? s.dotOk : state === "Partial" ? s.dotPart : s.dotNone;
  return <span className={`${s.dot} ${cls}`} aria-hidden />;
}
