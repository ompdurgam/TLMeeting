"use client";

import { useState } from "react";
import { CalendarClock, Mic, Play } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Form";
import { Alert, Modal } from "@/components/ui/Overlay";
import { api } from "@/lib/apiClient";
import { clockTime, dayNumber, to24Hour, toDmy, toIso } from "@/lib/dates";
import { useChange, usePortal } from "@/providers/PortalProvider";
import { useToast } from "@/providers/ToastProvider";
import type { Meeting } from "@/types/domain";

/** Starts or reschedules an upcoming meeting, or opens it once it is running. For the Chair and the Meeting Section. */
export default function StartMeeting({ meeting, size }: { meeting: Pick<Meeting, "no" | "date" | "title" | "status"> & { time?: string; venue?: string }; size?: "s" | "l" }) {
  const { role, demo, today, running, office } = usePortal();
  const run = useChange();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reschedOpen, setReschedOpen] = useState(false);
  const [reschedBusy, setReschedBusy] = useState(false);
  const [newDate, setNewDate] = useState(() => toIso(meeting.date));
  const [newTime, setNewTime] = useState(() => (meeting.time ? to24Hour(meeting.time) : "11:00"));
  const [newVenue, setNewVenue] = useState(() => meeting.venue || office.venues[0] || "");
  const [reason, setReason] = useState("");
  if (role !== "chair" && role !== "section") return null;
  const home = role === "chair" ? "/chair/live" : "/live";
  if (demo || running?.no === meeting.no)
    return (
      <Button size={size} icon={Mic} href={home}>
        Open live meeting
      </Button>
    );
  if (meeting.status !== "Agenda Published" && meeting.status !== "Scheduled") return null;
  const dayDiff = dayNumber(meeting.date) - dayNumber(today.date);
  const otherDay = dayDiff !== 0;
  const currentTime = clockTime();
  const beforeTime = dayDiff === 0 && !!meeting.time && to24Hour(meeting.time) > to24Hour(currentTime);
  const isEarly = dayDiff > 0 || beforeTime;

  const start = async () => {
    setBusy(true);
    const done = await run(() => api("POST", "/live/start", { no: meeting.no, confirmed: true }));
    if (done) window.location.assign(`${home}?autostart=1`);
    else {
      setBusy(false);
      setOpen(false);
    }
  };

  const openReschedule = () => {
    setNewDate(toIso(meeting.date));
    setNewTime(meeting.time ? to24Hour(meeting.time) : "11:00");
    setNewVenue(meeting.venue || office.venues[0] || "");
    setReason("");
    setReschedOpen(true);
  };

  const reschedule = async () => {
    setReschedBusy(true);
    const done = await run(() =>
      api<{ date: string; time: string }>("POST", `/meetings/${meeting.no}/reschedule`, {
        date: newDate,
        time: newTime,
        venue: newVenue || undefined,
        reason: reason.trim() || undefined,
      }),
    );
    setReschedBusy(false);
    if (done) {
      setReschedOpen(false);
      toast(`Meeting #${meeting.no} rescheduled to ${toDmy(newDate)}`);
    }
  };

  return (
    <>
      <span className="inline-flex flex-wrap items-center gap-2">
        <Button size={size} icon={Play} variant={otherDay ? "secondary" : "primary"} disabled={!!running} onClick={() => setOpen(true)}>
          Start meeting
        </Button>
        <Button size={size} icon={CalendarClock} variant="secondary" disabled={!!running} onClick={openReschedule}>
          Reschedule
        </Button>
      </span>
      <Modal
        open={reschedOpen}
        onClose={() => !reschedBusy && setReschedOpen(false)}
        size="s"
        title={`Reschedule meeting #${meeting.no}`}
        footer={
          <>
            <Button variant="secondary" disabled={reschedBusy} onClick={() => setReschedOpen(false)}>
              Cancel
            </Button>
            <Button
              icon={CalendarClock}
              loading={reschedBusy}
              disabled={!newDate || newDate < toIso(today.date) || !newTime}
              onClick={reschedule}
            >
              Save new schedule
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium text-t1">{meeting.title}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="New date"
              type="date"
              required
              min={toIso(today.date)}
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
            />
            <Input
              label="New time"
              type="time"
              required
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
            />
          </div>
          {office.venues.length > 0 && (
            <Select
              label="Venue"
              options={office.venues}
              value={newVenue}
              onChange={(e) => setNewVenue(e.target.value)}
            />
          )}
          <Textarea
            label="Reason (optional)"
            rows={2}
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Postponed due to Chair's tour programme"
          />
          <p className="text-xs text-t2">All invited departments will be notified of the new date and time.</p>
        </div>
      </Modal>
      <Modal
        open={open}
        onClose={() => !busy && setOpen(false)}
        size="s"
        title={isEarly ? `Start meeting #${meeting.no} early?` : `Start meeting #${meeting.no}?`}
        footer={
          <>
            <Button variant="secondary" disabled={busy} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button icon={Play} loading={busy} onClick={start}>
              {isEarly || otherDay ? "Continue & start meeting" : "Start meeting"}
            </Button>
          </>
        }
      >
        {isEarly && (
          <Alert
            tone="warning"
            title={
              dayDiff > 0
                ? `Scheduled for ${meeting.date}${meeting.time ? ` at ${meeting.time}` : ""} (today is ${today.date})`
                : `Scheduled for ${meeting.time} today (current time is ${currentTime})`
            }
          >
            You are starting this meeting before its scheduled time. Click Continue &amp; start meeting to begin now and notify departments.
          </Alert>
        )}
        {!isEarly && otherDay && (
          <Alert tone="warning" title={`This meeting was planned for ${meeting.date}. Today is ${today.date}.`} />
        )}
        <p className="body-l">{meeting.title}</p>
        <p className="body-m muted">Departments are told that the meeting has started.</p>
        {role === "section" && <p className="body-m muted">{`You are starting it for the ${office.designation}. This is recorded in the audit log.`}</p>}
      </Modal>
    </>
  );
}
