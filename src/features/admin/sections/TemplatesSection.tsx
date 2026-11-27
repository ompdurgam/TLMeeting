"use client";

import Tap from "@/components/ui/Tap";
import { useState } from "react";
import Button from "@/components/ui/Button";
import { MessageSquare } from "@/components/icons";
import { Card, EmptyState } from "@/components/ui/Card";
import { Channel } from "@/components/ui/Extras";
import { Input, Textarea } from "@/components/ui/Form";
import { useToast } from "@/providers/ToastProvider";
import s from "@/features/admin/admin.module.css";
import { api } from "@/lib/apiClient";
import type { AdminData } from "@/types/portal";
import { useChange, usePortal } from "@/providers/PortalProvider";

export default function TemplatesSection({ admin }: { admin: AdminData }) {
  if (admin.templates.length === 0)
    return (
      <Card>
        <EmptyState icon={MessageSquare} title="No message templates" text="Templates are added when an office is set up on the server." />
      </Card>
    );
  return <TemplateEditor admin={admin} />;
}

function TemplateEditor({ admin }: { admin: AdminData }) {
  const toast = useToast();
  const { demo } = usePortal();
  const run = useChange();
  const { templates } = admin;
  const [sel, setSel] = useState(templates[0].id);
  const tp = templates.find((x) => x.id === sel)!;
  const [body, setBody] = useState(tp.body);
  const preview = body.replace(/\{\{(\w+)\}\}/g, (all, key) => admin.templateSample[key] ?? all);

  return (
    <div className={s.tplGrid}>
      <Card title="Template library" pad={false}>
        <ul className={s.tplList}>
          {templates.map((x) => (
            <li key={x.id}>
              <Tap
                className={x.id === sel ? s.tplOn : s.tpl}
                onClick={() => {
                  setSel(x.id);
                  setBody(x.body);
                }}
              >
                <span className="stack g4">
                  <span className="strong">{x.name}</span>
                  <span className="caption mono muted">{x.id}</span>
                </span>
                <span className="row g8">
                  <Channel name={x.channel} />
                  <span className={`${s.state} ${x.status === "Approved" ? s.on : s.pending}`}>{x.status}</span>
                </span>
              </Tap>
            </li>
          ))}
        </ul>
      </Card>
      <Card title={tp.name} subtitle={tp.channel}>
        <Textarea label="Message body" value={body} onChange={(e) => setBody(e.target.value)} rows={5} maxLength={1024} />
        <div className="stack g8">
          <span className="label">Variables</span>
          <div className="row g4 wrap">
            {["officer", "ap_id", "title", "deadline", "days", "next_level", "meeting_no", "date", "cutoff"].map((v) => (
              <Tap key={v} className={s.var} onClick={() => setBody((b) => `${b} {{${v}}}`)}>
                {`{{${v}}}`}
              </Tap>
            ))}
          </div>
        </div>
        {demo && tp.channel === "SMS" && (
          <div className="grid cols-2" style={{ gap: 16 }}>
            <Input label="DLT template ID" defaultValue="1107169823456789012" />
            <Input label="Sender ID" defaultValue="STGOVT" />
          </div>
        )}
        <div className={s.preview}>
          <span className="caption muted">Preview</span>
          <p>{preview}</p>
        </div>
        <div className="row g8" style={{ justifyContent: "flex-end" }}>
          <Button disabled={!body.trim()} onClick={async () => (await run(() => api("PUT", `/admin/templates/${tp.id}`, { body: body.trim() }))) && toast("Template saved")}>Save</Button>
        </div>
      </Card>
    </div>
  );
}
