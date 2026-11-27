"use client";

import { CheckCircle2, Plug, XCircle } from "@/components/icons";
import { Card } from "@/components/ui/Card";
import s from "@/features/admin/admin.module.css";
import type { AdminData } from "@/types/portal";

export default function IntegrationsSection({ admin }: { admin: AdminData }) {
  return (
    <div className={s.integrations}>
      {admin.integrations.map((i) => (
        <Card key={i.name}>
          <div className="row between g8">
            <span className={s.intIcon}>
              <Plug size={20} aria-hidden />
            </span>
            <span className={`${s.state} ${i.connected ? s.on : s.off}`}>
              {i.connected ? <CheckCircle2 size={12} aria-hidden /> : <XCircle size={12} aria-hidden />} {i.connected ? "Connected" : "Not connected"}
            </span>
          </div>
          <div className="stack g4">
            <h2 className="h3">{i.name}</h2>
            <span className="body-m muted">{i.desc}</span>
            <span className="caption muted">{i.note}</span>
          </div>
        </Card>
      ))}
    </div>
  );
}
