"use client";

import { useState } from "react";
import { Mic, Play } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Alert, Modal } from "@/components/ui/Overlay";
import { api } from "@/lib/apiClient";
import { useChange, usePortal } from "@/providers/PortalProvider";
import type { Meeting } from "@/types/domain";

/** Starts a meeting, or opens it once it is running. For the Chair and the Meeting Section. */
export default function StartMeeting({ meeting, size }: { meeting: Pick<Meeting, "no" | "date" | "title" | "status">; size?: "s" | "l" }) {
  const { role, demo, today, running, office } = usePortal();
  const run = useChange();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  if (role !== "chair" && role !== "section") return null;
  const home = role === "chair" ? "/chair/live" : "/live";
  if (demo || running?.no === meeting.no)
    return (
      <Button size={size} icon={Mic} href={home}>
        Open live meeting
      </Button>
    );
  if (meeting.status !== "Agenda Published" && meeting.status !== "Scheduled") return null;
  const otherDay = meeting.date !== today.date;

  const start = async () => {
    setBusy(true);
    const done = await run(() => api("POST", "/live/start", { no: meeting.no, confirmed: true }));
    if (done) window.location.assign(`${home}?autostart=1`);
    else {
      setBusy(false);
      setOpen(false);
    }
  };
  return (
    <>
      <Button size={size} icon={Play} variant={otherDay ? "secondary" : "primary"} disabled={!!running} onClick={() => setOpen(true)}>
        Start meeting
      </Button>
      <Modal
        open={open}
        onClose={() => !busy && setOpen(false)}
        size="s"
        title={`Start meeting #${meeting.no}?`}
        footer={
          <>
            <Button variant="secondary" disabled={busy} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button icon={Play} loading={busy} onClick={start}>
              Start meeting
            </Button>
          </>
        }
      >
        {otherDay && <Alert tone="warning" title={`This meeting is planned for ${meeting.date}. Today is ${today.date}.`} />}
        <p className="body-l">{meeting.title}</p>
        <p className="body-m muted">Departments are told that the meeting has started.</p>
        {role === "section" && <p className="body-m muted">{`You are starting it for the ${office.designation}. This is recorded in the audit log.`}</p>}
      </Modal>
    </>
  );
}
