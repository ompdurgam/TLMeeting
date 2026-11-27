"use client";

import Tap from "@/components/ui/Tap";
import { useState } from "react";
import { Plus } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Toggle } from "@/components/ui/Form";
import { Alert } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";
import s from "@/features/admin/admin.module.css";
import { api } from "@/lib/apiClient";
import type { AdminData } from "@/types/portal";
import { useChange } from "@/providers/PortalProvider";

export default function AiSection({ admin }: { admin: AdminData }) {
  const toast = useToast();
  const run = useChange();
  const [enabled, setEnabled] = useState(admin.ai.enabled !== false);
  const [vocab, setVocab] = useState(admin.ai.vocabulary);
  const [word, setWord] = useState("");
  const add = () => {
    const w = word.trim();
    if (w) setVocab((v) => (v.includes(w) ? v : [...v, w]));
    setWord("");
  };
  return (
    <>
      <Alert tone="info" title="All AI output needs a human check">
        AI drafts are never issued automatically. Every summary, action point and translation must be accepted by an officer.
      </Alert>
      <Card title="AI service" subtitle="Ask AI, draft proceedings, insights, live detection and voice updates">
        <Toggle label="Use the AI service" description="Turn off to stop sending anything to it." checked={enabled} onChange={setEnabled} />
        <p className="body-m">{admin.aiService.configured ? `In use: ${admin.aiService.label} · ${admin.aiService.model}` : "Not set up. Add the AI settings on the server."}</p>
        <Alert tone="warning" title="Check the terms before using official records">
          What is sent depends on the service. On Google’s unpaid tier it may be used to improve products and read by people. A local model keeps it in-house.
        </Alert>
      </Card>
      <Card title="Custom vocabulary" subtitle="Places, schemes and abbreviations, to help transcription">
        <form
          className="row g8"
          style={{ alignItems: "flex-end" }}
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <div className="grow">
            <Input label="Add term" maxLength={60} value={word} onChange={(e) => setWord(e.target.value)} placeholder="e.g. Jal Jeevan" />
          </div>
          <Button type="submit" variant="secondary" icon={Plus}>
            Add
          </Button>
        </form>
        <div className="row g4 wrap">
          {vocab.map((v) => (
            <span key={v} className={s.term}>
              {v}
              <Tap aria-label={`Remove ${v}`} onClick={() => setVocab((all) => all.filter((x) => x !== v))}>
                ×
              </Tap>
            </span>
          ))}
        </div>
      </Card>
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <Button onClick={async () => (await run(() => api("PUT", "/admin/settings/ai", { enabled, vocabulary: vocab }))) && toast("AI settings saved")}>Save changes</Button>
      </div>
    </>
  );
}
