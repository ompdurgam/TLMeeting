"use client";

import Attachments from "@/components/records/Attachments";
import type { DepartmentItem } from "@/types/portal";
import MuiButton from "@mui/material/Button";
import { useState } from "react";
import { Send } from "@/components/icons";
import type { ActionStatus } from "@/types/domain";
import s from "@/features/mobile/mobile.module.css";
import SentScreen from "@/features/mobile/SentScreen";
import { TopBar } from "@/features/mobile/shared";

export default function UpdateScreen({ item, back, onSave }: { item: DepartmentItem; back: () => void; onSave: (s: ActionStatus, remark: string) => Promise<boolean> }) {
  const [status, setStatus] = useState<ActionStatus>(item.status === "Completed" ? "Completed" : "In Progress");
  const [remark, setRemark] = useState("");
  const [done, setDone] = useState(false);

  if (done)
    return (
      <SentScreen title="Update sent" heading="Update submitted" back={back}>
        {item.id} is now <strong>{status}</strong>. The TL Section can see it on the portal.
      </SentScreen>
    );

  return (
    <>
      <TopBar title="Update status" back={back} />
      <div className={s.body}>
        <span className={s.itemTitle}>{item.title}</span>
        <fieldset className={s.radioGroup}>
          <legend>Status</legend>
          {(["In Progress", "Completed", "Not Started"] as ActionStatus[]).map((st) => (
            <label key={st} className={status === st ? s.radioOn : s.radio}>
              <input type="radio" name="st" checked={status === st} onChange={() => setStatus(st)} />
              {st}
            </label>
          ))}
        </fieldset>
        <label className={s.field}>
          <span>Remarks</span>
          <span className={s.textareaWrap}>
            <textarea rows={4} value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="What has been done since the last meeting?" />
            
          </span>
        </label>
        <div className={s.field}>
          <span>Evidence</span>
          <Attachments actionPoint={item.id} camera />
        </div>
      </div>
      <div className={s.sticky}>
        <MuiButton variant="contained" className={s.primary}
          disabled={!remark.trim()}
          onClick={async () => setDone(await onSave(status, remark.trim()))}
        >
          <Send size={18} aria-hidden /> Submit update
        </MuiButton>
      </div>
    </>
  );
}
