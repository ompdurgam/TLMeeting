"use client";

import { Card, KpiCard, KpiRow } from "@/components/ui/Card";
import type { AdminData } from "@/types/portal";

const size = (n: number) => (n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

export default function HealthSection({ admin }: { admin: AdminData }) {
  const { health, aiService } = admin;
  return (
    <>
      <KpiRow>
        <KpiCard label="People signed in" value={String(health.sessions)} />
        <KpiCard label="Messages waiting" value={String(health.queued)} tone={health.queued ? "due" : "completed"} />
        <KpiCard label="Uploaded files" value={size(health.storedBytes)} />
        <KpiCard label="AI service" value={aiService.configured ? "On" : "Off"} tone={aiService.configured ? "completed" : "due"} />
      </KpiRow>
      <Card title="Server">
        <p className="body-m" style={{ margin: 0 }}>{`Running since ${new Date(health.upSince).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`}</p>
        <p className="caption muted" style={{ margin: 0 }}>
          For monitoring, /api/v1/health answers 200 when the portal and its database are working, and 503 when not.
        </p>
      </Card>
    </>
  );
}
