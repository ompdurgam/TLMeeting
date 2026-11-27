"use client";

import { usePortal } from "@/providers/PortalProvider";
import { CalendarClock, MapPin, Upload, Video } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { Countdown, DaysBadge, StatusChip } from "@/components/ui/Chips";
import UpdateBadge from "./UpdateBadge";

export default function DepartmentAgenda() {
  const { next, departmentItems: items, dept, deptById } = usePortal();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[{ label: "My TL Tasks", href: "/dept" }, { label: "Next TL Agenda" }]}
        title="My Agenda"
        status={<Countdown label={`Meeting ${next.countdown}`} />}
        description={`Only the items for ${deptById(dept ?? "").name} in the next TL meeting.`}
        actions={
          <Button icon={Upload} href="/dept/updates">
            Submit ATR Updates
          </Button>
        }
      />

      <Card>
        <div className="flex flex-wrap items-center gap-6 text-sm text-t1">
          <span className="inline-flex items-center gap-2">
            <CalendarClock size={17} className="text-primary-600" aria-hidden />
            TL Meeting #{next.no} · {next.day}, {next.date}, {next.time}
          </span>
          <span className="inline-flex items-center gap-2">
            <MapPin size={17} className="text-primary-600" aria-hidden /> {next.venue}
          </span>
          <span className="inline-flex items-center gap-2">
            <Video size={17} className="text-primary-600" aria-hidden /> {next.vc}
          </span>
        </div>
      </Card>

      <Card title={`${items.length} items for your department`} subtitle="Agenda numbers match the meeting agenda.">
        <ul className="divide-y divide-bd">
          {items.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-3 py-3.5 first:pt-0 last:pb-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-xs font-bold text-primary-700 tabular-nums">
                {i.agendaNo}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-sm font-semibold text-t1">{i.title}</span>
                <span className="text-xs text-t2">
                  {i.id} · Deadline {i.deadline} · from meeting {i.source}
                </span>
              </div>
              <DaysBadge days={i.daysLeft} />
              <StatusChip status={i.status} size="s" />
              <UpdateBadge updated={i.updated} />
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
