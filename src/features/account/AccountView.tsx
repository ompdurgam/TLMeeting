"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Form";
import { Alert } from "@/components/ui/Overlay";
import { api, errorMessage } from "@/lib/apiClient";
import { usePortal } from "@/providers/PortalProvider";
import { useToast } from "@/providers/ToastProvider";

const EMPTY = { current: "", next: "", again: "" };

export default function AccountView({ parichay }: { parichay: string }) {
  const { person, office, demo } = usePortal();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [first, setFirst] = useState(false);
  useEffect(() => setFirst(new URLSearchParams(window.location.search).has("first")), []);

  const save = async () => {
    if (form.next !== form.again) return setProblem("The new passwords do not match.");
    setBusy(true);
    setProblem(null);
    try {
      await api("POST", "/auth/password", { current: form.current, next: form.next });
      setForm(EMPTY);
      toast("Password changed. You were signed out on other devices.");
      if (first) window.location.assign("/");
    } catch (e) {
      setProblem(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="My account" description="Your profile and password." />
      {first && (
        <Alert tone="info" title="Set your own password">
          You signed in with a temporary password. Choose a new one to continue.
        </Alert>
      )}
      <div className="grid cols-2">
        <Card title="Profile">
          <dl className="stack g8 body-m">
            {[
              ["Name", person.name],
              ["Designation", person.designation],
              ["Role", person.label],
              ["Office", office.org],
              ["User ID", parichay || "—"],
            ].map(([k, v]) => (
              <div key={k} className="row between g8">
                <dt className="muted">{k}</dt>
                <dd className="strong" style={{ margin: 0 }}>
                  {v}
                </dd>
              </div>
            ))}
          </dl>
          <p className="caption muted">If something is wrong, ask the administrator to correct it.</p>
        </Card>
        {!demo && (
          <Card title="Change password" subtitle="At least 12 characters, with letters and a number.">
            <form
              className="stack g16"
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <input type="text" name="username" autoComplete="username" value={parichay} readOnly hidden />
              <Input label="Current password" type="password" autoComplete="current-password" required value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} />
              <Input label="New password" type="password" autoComplete="new-password" required minLength={12} value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} />
              <Input label="New password again" type="password" autoComplete="new-password" required value={form.again} onChange={(e) => setForm({ ...form, again: e.target.value })} />
              {problem && <Alert tone="error" title={problem} />}
              <div>
                <Button type="submit" loading={busy} disabled={!form.current || form.next.length < 12 || !form.again}>
                  Change password
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
