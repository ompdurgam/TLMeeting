"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { CalendarClock } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, EmptyState } from "@/components/ui/Card";
import { usePortal } from "@/providers/PortalProvider";
import LiveConsole from "./LiveConsole";
import StartMeeting from "@/components/records/StartMeeting";

const REFRESH_MS = 4000;

/** The live console while a meeting runs; before and after that, a way to start one. */
export default function LiveRoom() {
  const { demo, role, running, meetings, next, proceedings, last } = usePortal();
  const client = useQueryClient();
  // The Chair and the Section work on the same meeting from different computers
  useEffect(() => {
    if (demo) return;
    const id = setInterval(() => void client.invalidateQueries({ queryKey: ["portal"] }), REFRESH_MS);
    return () => clearInterval(id);
  }, [demo, client]);

  if (demo || running) return <LiveConsole key={running?.no ?? 0} />;
  const meeting = meetings.find((m) => m.no === next.no);
  const held = meeting?.status === "Processing";
  return (
    <main style={{ maxWidth: 640, margin: "10vh auto", padding: 16 }}>
      <Card>
        <EmptyState
          icon={CalendarClock}
          title={held ? `Meeting #${next.no} has ended` : "No meeting is running"}
          text={held ? `It can be reviewed once the proceedings of meeting #${last.no} are issued (now: ${proceedings}).` : `Next: #${next.no} · ${meeting?.title ?? ""} · ${next.date}, ${next.time}`}
        />
        <div className="row g8 wrap" style={{ justifyContent: "center" }}>
          {meeting && <StartMeeting meeting={meeting} />}
          <Button variant="secondary" href={role === "chair" ? "/chair" : "/section"}>
            Back to dashboard
          </Button>
        </div>
      </Card>
    </main>
  );
}
