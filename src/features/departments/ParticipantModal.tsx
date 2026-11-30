"use client";

import { useEffect, useState } from "react";
import { KeyRound, Search } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Form";
import DesignationInput from "@/components/ui/DesignationInput";
import { Alert, Modal } from "@/components/ui/Overlay";
import { api } from "@/lib/apiClient";
import { useChange } from "@/providers/PortalProvider";
import { useToast } from "@/providers/ToastProvider";

export type ParticipantForm = {
  id: string;
  name: string;
  nameHi: string;
  short: string;
  hod: string;
  nodal: string;
  mobile: string;
  email: string;
  username: string;
};

export const EMPTY_PARTICIPANT: ParticipantForm = {
  id: "",
  name: "",
  nameHi: "",
  short: "",
  hod: "",
  nodal: "",
  mobile: "",
  email: "",
  username: "",
};

type LookupResult =
  | { found: true; parichay: string; name: string; designation: string; email: string | null; mobile: string | null }
  | { found: false };

type SaveResult = { id?: string; username?: string; password?: string; existingUser?: boolean };

export default function ParticipantModal({
  open,
  initial,
  showHindi = false,
  onClose,
  onSaved,
}: {
  open: boolean;
  initial: ParticipantForm;
  showHindi?: boolean;
  onClose: () => void;
  onSaved?: (res: SaveResult) => void;
}) {
  const run = useChange();
  const toast = useToast();
  const [form, setForm] = useState<ParticipantForm>(initial);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [lookup, setLookup] = useState<LookupResult | null>(null);
  const [issued, setIssued] = useState<{ username: string; password: string; mobile?: string; email?: string } | null>(null);

  useEffect(() => {
    if (open) {
      setForm(initial);
      setLookup(null);
      setIssued(null);
    }
  }, [open, initial]);

  const checkUser = async (emailVal = form.email, mobileVal = form.mobile) => {
    const e = emailVal.trim();
    const m = mobileVal.trim();
    if (!e && !m) {
      setLookup(null);
      return;
    }
    setChecking(true);
    try {
      const qs = new URLSearchParams();
      if (e) qs.set("email", e);
      if (m) qs.set("mobile", m);
      const res = await api<LookupResult>("GET", `/admin/departments/lookup?${qs.toString()}`);
      setLookup(res);
    } catch {
      setLookup(null);
    } finally {
      setChecking(false);
    }
  };

  const save = async () => {
    setBusy(true);
    const body = {
      name: form.name.trim(),
      nameHi: form.nameHi.trim(),
      short: form.short.trim(),
      hod: form.hod.trim(),
      nodal: form.nodal.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim(),
      username: lookup?.found ? "" : form.username.trim().toLowerCase(),
    };
    const res = await run(() =>
      form.id
        ? api<SaveResult>("PUT", `/admin/departments/${form.id}`, body)
        : api<SaveResult>("POST", "/admin/departments", body),
    );
    setBusy(false);
    if (!res) return;
    onSaved?.(res.data);
    if (res.data.password && res.data.username) {
      setIssued({ username: res.data.username, password: res.data.password, mobile: body.mobile, email: body.email });
      toast("Participant saved & login credentials generated");
      return;
    }
    if (res.data.existingUser && res.data.username) {
      toast(`Participant mapped to existing user ${res.data.username}`);
    } else {
      toast(form.id ? "Participant updated" : "Participant added to office directory");
    }
    onClose();
  };

  if (issued) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        size="s"
        title="Participant login created"
        footer={<Button onClick={onClose}>Done</Button>}
      >
        <div className="flex flex-col gap-3">
          <Alert tone="success" title="Account ready for portal login">
            The participant can sign in using their username, email, or mobile number and must change this password on first login.
          </Alert>
          <div className="rounded-lg border border-bd bg-subtle p-3 text-sm space-y-1">
            <div><span className="text-t2">Username: </span><strong className="font-mono text-t1">{issued.username}</strong></div>
            {issued.mobile && <div><span className="text-t2">Mobile: </span><strong className="font-mono text-t1">{issued.mobile}</strong></div>}
            {issued.email && <div><span className="text-t2">Email: </span><strong className="font-mono text-t1">{issued.email}</strong></div>}
            <div className="flex items-center gap-1.5 pt-1">
              <KeyRound size={14} className="text-primary-600" aria-hidden />
              <span className="text-t2">Temporary password: </span>
              <strong className="font-mono text-t1">{issued.password}</strong>
            </div>
          </div>
        </div>
      </Modal>
    );
  }

  const hasContact = Boolean(form.mobile.trim() || form.email.trim());

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      size="s"
      title={form.id ? "Edit participant / unit" : "Add participant / unit"}
      footer={
        <>
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={busy}
            disabled={!form.name.trim() || !form.short.trim() || !form.hod.trim()}
            onClick={save}
          >
            {form.id ? "Save changes" : "Add participant"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <Input
          label="Department / Unit / Directorate"
          required
          maxLength={120}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="e.g. Directorate of Land Records / CMHO"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Short name"
            required
            maxLength={40}
            value={form.short}
            onChange={(e) => setForm({ ...form, short: e.target.value })}
            placeholder="e.g. Land Records"
          />
          <DesignationInput
            label="Assigned designation / HoD"
            required
            value={form.hod}
            onChange={(hod) => setForm({ ...form, hod })}
            placeholder="Type, e.g. Director, Executive Engineer"
          />
        </div>
        <Input
          label="Representative officer name (optional)"
          maxLength={120}
          value={form.nodal}
          onChange={(e) => setForm({ ...form, nodal: e.target.value })}
          placeholder="Who attends the TL meeting"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Mobile number"
            maxLength={20}
            value={form.mobile}
            onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            onBlur={() => checkUser(form.email, form.mobile)}
            placeholder="e.g. 9826012345"
          />
          <Input
            label="Email"
            type="email"
            maxLength={160}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            onBlur={() => checkUser(form.email, form.mobile)}
            placeholder="officer@gov.in"
          />
        </div>
        {hasContact && (
          <div className="flex items-center justify-between gap-2">
            <Button size="s" variant="secondary" icon={Search} loading={checking} onClick={() => checkUser()}>
              Check existing user
            </Button>
            <span className="text-xs text-t3">Checks database by email or mobile</span>
          </div>
        )}
        {lookup?.found && (
          <Alert tone="info" title={`Existing user found: ${lookup.parichay}`}>
            {lookup.name} ({lookup.designation}) will be mapped to this participant. They can sign in with their existing username, email, or mobile.
          </Alert>
        )}
        {hasContact && lookup && !lookup.found && (
          <>
            <Input
              label="Assigned username (optional)"
              maxLength={60}
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase().replace(/[^a-z0-9.]/g, "") })}
              placeholder="Auto-generated if left blank"
            />
            <p className="text-xs text-t2">
              No matching user in database. A new account will be created so they can log in with username, email, or mobile.
            </p>
          </>
        )}
        {showHindi && (
          <Input
            label="Hindi name (optional)"
            maxLength={120}
            value={form.nameHi}
            onChange={(e) => setForm({ ...form, nameHi: e.target.value })}
          />
        )}
      </div>
    </Modal>
  );
}
