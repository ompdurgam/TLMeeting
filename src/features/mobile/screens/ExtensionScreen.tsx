"use client";

import { usePortal } from "@/providers/PortalProvider";
import type { DepartmentItem } from "@/types/portal";
import MuiButton from "@mui/material/Button";
import { useState } from "react";
import { CalendarDays, Send } from "@/components/icons";
import s from "@/features/mobile/mobile.module.css";
import SentScreen from "@/features/mobile/SentScreen";
import { TopBar } from "@/features/mobile/shared";
import { addDays, dayNumber, toIso } from "@/lib/dates";

export default function ExtensionScreen({ item, back, onSave }: { item: DepartmentItem; back: () => void; onSave: (date: string, reason: string) => Promise<boolean> }) {
  const { today } = usePortal();
  const [days, setDays] = useState(7);
  const [reason, setReason] = useState("");
  const [sent, setSent] = useState(false);
  // An overdue item is extended from today, not from a date already past
  const base = dayNumber(item.deadline) > dayNumber(today.date) ? item.deadline : today.date;
  const newDate = addDays(base, days);

  if (sent)
    return (
      <SentScreen title="Extension" heading="Request sent" back={back}>
        The Chair will decide. You&apos;ll get a notification when it&apos;s decided.
      </SentScreen>
    );

  return (
    <>
      <TopBar title="Request extension" back={back} />
      <div className={s.body}>
        <span className={s.itemTitle}>{item.title}</span>
        <dl className={s.facts}>
          <div>
            <dt>Current deadline</dt>
            <dd>{item.deadline}</dd>
          </div>
          <div>
            <dt>New deadline</dt>
            <dd className="c-primary strong">{newDate}</dd>
          </div>
        </dl>
        <label className={s.field}>
          <span>New deadline</span>
          <span className={s.inputWrap}>
            <CalendarDays size={18} className="muted" aria-hidden />
            <input
              type="date"
              value={toIso(newDate)}
              min={toIso(item.deadline)}
              onChange={(e) => {
                const [y, m, d] = e.target.value.split("-").map(Number);
                const [od, om, oy] = item.deadline.split("-").map(Number);
                const diff = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(oy, om - 1, od)) / 86400000);
                if (diff > 0) setDays(diff);
              }}
              aria-label="New deadline"
            />
          </span>
        </label>
        <fieldset className={s.radioGroup}>
          <legend>Quick pick</legend>
          {[7, 15, 30].map((d) => (
            <label key={d} className={days === d ? s.radioOn : s.radio}>
              <input type="radio" name="days" checked={days === d} onChange={() => setDays(d)} />
              {d} days
            </label>
          ))}
        </fieldset>
        <label className={s.field}>
          <span>Reason (required)</span>
          <span className={s.textareaWrap}>
            <textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is more time needed?" maxLength={500} />
          </span>
          <span className="caption muted">{reason.length}/500</span>
        </label>
        {item.status === "Extension Requested" || item.daysLeft < -3 ? (
          <div className={s.banner}>
            <strong>This item has been extended before.</strong>
            <span>A second extension needs Chair approval.</span>
          </div>
        ) : null}
      </div>
      <div className={s.sticky}>
        <MuiButton variant="contained" className={s.primary}
          disabled={reason.trim().length < 10}
          onClick={async () => setSent(await onSave(newDate, reason.trim()))}
        >
          <Send size={18} aria-hidden /> Send request
        </MuiButton>
      </div>
    </>
  );
}
