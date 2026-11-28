"use client";

import type { PortalUser } from "@/types/portal";
import type { Role } from "@/types/domain";
import { ROLES, roleInfo } from "@/config/roles";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { useState } from "react";
import { KeyRound, RefreshCw, UserPlus, UserX } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, KpiCard, KpiRow, Person } from "@/components/ui/Card";
import { DeptTag } from "@/components/ui/Chips";
import { Input, SearchInput, Select } from "@/components/ui/Form";
import { Alert, Modal, Tabs } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";
import t from "@/components/ui/Table.module.css";
import s from "@/features/admin/admin.module.css";
import { api } from "@/lib/apiClient";
import type { AdminData } from "@/types/portal";
import { useChange } from "@/providers/PortalProvider";

const DESIGNATIONS = [
  "Chief Secretary",
  "Additional Chief Secretary",
  "Principal Secretary",
  "Secretary",
  "Special Secretary",
  "Commissioner",
  "District Collector",
  "CEO, Zila Panchayat",
  "Additional Collector",
  "Director",
  "Head of Department",
  "Joint Secretary",
  "Deputy Secretary",
  "Under Secretary",
  "Section Officer, TL Section",
  "Nodal Officer",
  "District Officer",
  "CMIT Fellow",
  "System Admin",
  "Other",
] as const;

export default function UsersSection({ admin }: { admin: AdminData }) {
  const toast = useToast();
  const run = useChange();
  const { users, departments } = admin;
  const [q, setQ] = useState("");
  const [role, setRole] = useState("All");
  const [invite, setInvite] = useState(false);
  const [ask, setAsk] = useState<PortalUser | null>(null);
  const [issued, setIssued] = useState<{ id: string; password: string } | null>(null);
  const [customDesignation, setCustomDesignation] = useState(false);
  const blank = { parichay: "", name: "", designation: "", email: "", mobile: "", role: "chair" as Role, officeId: admin.places[0]?.id ?? "", dept: "" };
  const [form, setForm] = useState(blank);
  const place = admin.places.find((p) => p.id === form.officeId);
  const ready = /^[a-z][a-z0-9.]{2,59}$/.test(form.parichay) && form.name.trim() && form.designation.trim() && !!form.officeId && (form.role !== "dept" || form.dept);
  const create = async () => {
    const done = await run(() => api<{ password: string }>("POST", "/admin/users", { ...form, dept: form.role === "dept" ? form.dept : undefined }));
    if (!done) return;
    setInvite(false);
    setCustomDesignation(false);
    setIssued({ id: form.parichay, password: done.data.password });
    setForm(blank);
  };
  const reset = async () => {
    if (!ask) return;
    const done = await run(() => api<{ password: string }>("POST", `/admin/users/${encodeURIComponent(ask.parichay)}/password`));
    setAsk(null);
    if (done) setIssued({ id: ask.parichay, password: done.data.password });
  };
  const rows = users.filter((u) => (role === "All" || u.role === role) && `${u.name} ${u.designation} ${u.parichay}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <KpiRow>
        <KpiCard label="Active users" value={String(users.filter((u) => u.active).length)} />
        <KpiCard label="Department officers" value={String(users.filter((u) => u.role === "Department Officer" && u.active).length)} tone="progress" />
        <KpiCard label="Chairs" value={String(users.filter((u) => u.role === "Chair" && u.active).length)} tone="completed" />
        <KpiCard label="Never signed in" value={String(users.filter((u) => u.active && u.last === "Never").length)} tone="due" />
      </KpiRow>
      <Card
        pad={false}
      >
        <div className={s.toolbar}>
          <div className={s.search}>
            <SearchInput placeholder="Search name, designation or Parichay ID" value={q} onChange={setQ} />
          </div>
          <Tabs
            variant="segmented"
            value={role}
            onChange={setRole}
            tabs={["All", "Chair", "TL Section", "Department Officer", "Admin"].map((r) => ({ id: r, label: r }))}
          />
          <div className={s.end}>
            <Button icon={UserPlus} onClick={() => setInvite(true)}>
              Create user
            </Button>
          </div>
        </div>
        <div className={t.wrap}>
          <Table className={t.table}>
            <TableHead>
              <TableRow>
                <TableCell>Officer</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Parichay ID</TableCell>
                <TableCell>Last sign-in</TableCell>
                <TableCell>Status</TableCell>
                <TableCell className={t.fixed}>
                  <span className="sr-only">Actions</span>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((u) => {
                const d = departments.find((x) => x.id === u.dept);
                return (
                  <TableRow hover key={u.parichay} className={u.active ? "" : s.inactive}>
                    <TableCell>
                      <Person name={u.name} designation={u.designation} />
                    </TableCell>
                    <TableCell>
                      <span className={s.role}>{u.role}</span>
                    </TableCell>
                    <TableCell>{d ? <DeptTag name={d.name} color={d.color} /> : <span className="muted">{u.scope ?? "All (read)"}</span>}</TableCell>
                    <TableCell className="mono">{u.parichay}</TableCell>
                    <TableCell className="muted">{u.last}</TableCell>
                    <TableCell>
                      <span className={`${s.state} ${u.active ? s.on : s.off}`}>{u.active ? "Active" : "Deactivated"}</span>
                    </TableCell>
                    <TableCell className={t.fixed}>
                      <div className="row g4">
                        <Button variant="ghost" size="s" icon={KeyRound} aria-label={`Reset password of ${u.name}`} onClick={() => setAsk(u)} />
                        <Button
                          variant="ghost"
                          size="s"
                          icon={u.active ? UserX : RefreshCw}
                          aria-label={u.active ? `Deactivate ${u.name}` : `Reactivate ${u.name}`}
                          onClick={async () => {
                            if (await run(() => api("PATCH", `/admin/users/${encodeURIComponent(u.parichay)}`, { active: !u.active }))) toast(u.active ? `${u.name} deactivated` : `${u.name} reactivated`, u.active ? "warning" : "success");
                          }}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Modal
        open={invite}
        onClose={() => setInvite(false)}
        title="Create user"
        footer={
          <>
            <Button variant="secondary" onClick={() => setInvite(false)}>
              Cancel
            </Button>
            <Button icon={UserPlus} disabled={!ready} onClick={create}>
              Create
            </Button>
          </>
        }
      >
        <Input label="User ID" required maxLength={60} helper="Small letters, numbers and dots, for example akumar.rev" value={form.parichay} onChange={(e) => setForm({ ...form, parichay: e.target.value.toLowerCase().trim() })} />
        <div className="grid cols-2" style={{ gap: 16 }}>
          <Input label="Name" required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Select
            label="Designation"
            required
            options={["", ...DESIGNATIONS]}
            value={customDesignation ? "Other" : form.designation}
            onChange={(e) => {
              const v = e.target.value;
              if (v === "Other") {
                setCustomDesignation(true);
                setForm({ ...form, designation: "" });
              } else {
                setCustomDesignation(false);
                setForm({ ...form, designation: v });
              }
            }}
          />
          {customDesignation && (
            <Input
              label="Custom designation"
              required
              maxLength={120}
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              placeholder="Enter designation"
            />
          )}
          <Select label="Role" options={ROLES.map((r) => roleInfo[r].label)} value={roleInfo[form.role].label} onChange={(e) => setForm({ ...form, role: ROLES.find((r) => roleInfo[r].label === e.target.value) ?? "dept" })} />
          <Select
            label="Office"
            required
            options={["", ...admin.places.map((p) => `${p.designation} (${p.id.toUpperCase()})`)]}
            value={place ? `${place.designation} (${place.id.toUpperCase()})` : ""}
            onChange={(e) => {
              const found = admin.places.find((p) => `${p.designation} (${p.id.toUpperCase()})` === e.target.value);
              setForm({ ...form, officeId: found?.id ?? "", dept: "" });
            }}
          />
        </div>
        {form.role === "dept" && <Select label="Department" required options={["", ...(place?.departments.map((d) => d.name) ?? [])]} value={place?.departments.find((d) => d.id === form.dept)?.name ?? ""} onChange={(e) => setForm({ ...form, dept: place?.departments.find((d) => d.name === e.target.value)?.id ?? "" })} />}
        <div className="grid cols-2" style={{ gap: 16 }}>
          <Input label="Official email" type="email" maxLength={160} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Mobile number" type="tel" maxLength={20} value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="e.g. +91 9876543210" />
        </div>
        <Alert tone="info" title="Department officers see only their own department’s action points." />
      </Modal>

      <Modal
        open={ask !== null}
        onClose={() => setAsk(null)}
        size="s"
        title="Reset password?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAsk(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={reset}>
              Reset
            </Button>
          </>
        }
      >
        <p className="body-l">{`${ask?.name ?? ""} will be signed out everywhere and get a new temporary password.`}</p>
      </Modal>

      <Modal open={issued !== null} onClose={() => setIssued(null)} size="s" title="Temporary password" footer={<Button onClick={() => setIssued(null)}>Done</Button>}>
        <p className="body-l">Give this to the officer in person. It is shown only once, and must be changed at first sign-in.</p>
        <p className="h3 mono" translate="no">
          {issued?.id}
        </p>
        <p className="h2 mono" translate="no" style={{ userSelect: "all" }}>
          {issued?.password}
        </p>
      </Modal>
    </>
  );
}
