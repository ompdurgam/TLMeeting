"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { MeetingStatusChip } from "@/components/ui/Chips";
import { Tabs } from "@/components/ui/Overlay";
import Button from "@/components/ui/Button";
import Link from "@/components/ui/AppLink";
import StartMeeting from "@/components/records/StartMeeting";
import { ClipboardList, FileText, MapPin, Video } from "@/components/icons";
import { dayNumber } from "@/lib/dates";
import { usePortal } from "@/providers/PortalProvider";

/** MeetingOnline-inspired tabbed feed: Upcoming/Live TL meetings & Conducted/Issued minutes. */
export default function UpcomingMeetings() {
  const { meetings, published, today } = usePortal();
  const [tab, setTab] = useState<"upcoming" | "conducted">("upcoming");

  const all = [...meetings, ...published];
  const upcoming = all
    .filter((m) => ["Live", "Processing", "Agenda Published", "Scheduled"].includes(m.status))
    .sort((a, b) => dayNumber(a.date) - dayNumber(b.date));
  const conducted = all
    .filter((m) => ["Ready for Review", "Awaiting Chair Approval", "Proceedings Issued"].includes(m.status))
    .sort((a, b) => dayNumber(b.date) - dayNumber(a.date));

  const shown = tab === "upcoming" ? upcoming : conducted;

  return (
    <Card
      title="TL Meetings & Proceedings"
      subtitle="Scheduled, live, and recently conducted TL review meetings"
      actions={
        <Tabs
          variant="segmented"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "upcoming", label: "Upcoming & Live", count: upcoming.length },
            { id: "conducted", label: "Conducted & Minutes", count: conducted.length },
          ]}
        />
      }
      footer={{ label: "Open full meetings calendar", href: "/meetings" }}
    >
      {shown.length === 0 ? (
        <p className="py-4 text-sm text-t2">
          {tab === "upcoming" ? "No upcoming meetings scheduled." : "No conducted meetings yet."}
        </p>
      ) : (
        <ul className="divide-y divide-bd">
          {shown.slice(0, 5).map((m) => {
            const monthLabel =
              ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][
                Number(m.date.slice(3, 5)) - 1
              ] ?? "";
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-4 py-3.5 first:pt-0 last:pb-0">
                <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-bd bg-subtle text-center">
                  <span className="text-base font-bold leading-none text-t1 tabular-nums">{m.date.slice(0, 2)}</span>
                  <span className="mt-0.5 text-[10px] font-semibold uppercase text-t2">{monthLabel}</span>
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/meetings/${m.id}`}
                      className="text-sm font-semibold text-t1 hover:text-primary-600 transition-colors break-words"
                    >
                      {`#${m.no} · ${m.title}`}
                    </Link>
                    <MeetingStatusChip status={m.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-t2 [overflow-wrap:anywhere]">
                    <span>{m.date === today.date ? "Today" : m.date} · {m.time}</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={12} aria-hidden /> {m.venue}
                    </span>
                    {m.vc && (
                      <span className="inline-flex items-center gap-1">
                        <Video size={12} aria-hidden /> {m.vc}
                      </span>
                    )}
                    <span>{m.departments} depts</span>
                    {m.actionPoints > 0 && <span>{m.actionPoints} action points</span>}
                  </div>
                </div>

                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0">
                  {tab === "upcoming" ? (
                    <>
                      <Button size="s" variant="secondary" icon={ClipboardList} href={`/meetings/${m.id}?tab=agenda`}>
                        Agenda
                      </Button>
                      <StartMeeting meeting={m} size="s" />
                    </>
                  ) : (
                    <>
                      <Button size="s" variant="secondary" icon={FileText} href={`/meetings/${m.id}?tab=proceedings`}>
                        Minutes
                      </Button>
                      {m.status === "Awaiting Chair Approval" && (
                        <Button size="s" href="/approval">
                          Approve
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
