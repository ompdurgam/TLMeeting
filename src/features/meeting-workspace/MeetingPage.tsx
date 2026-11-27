"use client";

import { SearchX } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, EmptyState } from "@/components/ui/Card";
import { usePortal } from "@/providers/PortalProvider";
import type { Role } from "@/types/domain";
import MeetingWorkspace from "./MeetingWorkspace";

/** Finds the meeting in this office, including those published from the wizard. */
export default function MeetingPage({ id, role, onlyDept }: { id: string; role: Role; onlyDept?: string }) {
  const { meetings, published } = usePortal();
  const created = published.find((m) => m.id === id);
  const meeting = meetings.find((m) => m.id === id) ?? created;
  if (!meeting)
    return (
      <Card>
        <EmptyState icon={SearchX} title="Meeting not found" text="It may have been removed by Reset demo data, or your department is not part of it." action={<Button href="/meetings">All meetings</Button>} />
      </Card>
    );
  return <MeetingWorkspace meeting={meeting} created={created} role={role} onlyDept={onlyDept} />;
}
