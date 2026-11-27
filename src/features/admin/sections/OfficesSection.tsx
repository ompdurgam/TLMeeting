"use client";

import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { useState } from "react";
import { UserPlus } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, Person } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";
import t from "@/components/ui/Table.module.css";
import s from "@/features/admin/admin.module.css";
import { api } from "@/lib/apiClient";
import { LEVELS } from "@/types/portal";
import type { AdminData } from "@/types/portal";
import { useChange } from "@/providers/PortalProvider";

export default function OfficesSection({ admin }: { admin: AdminData }) {
  const toast = useToast();
  const run = useChange();
  const rows = admin.offices;
  const [open, setOpen] = useState(false);
  const blank = { designation: "", officer: "", level: "District" as string, jurisdiction: "", reportsTo: "Chief Secretary" };
  const [form, setForm] = useState(blank);
  const ok = form.designation.trim() && form.officer.trim() && form.jurisdiction.trim();
  return (
    <>
      <Card
        pad={false}
        title="Authorised chairs"
        subtitle="An officer’s office decides which dashboard, meetings, departments and action points they see."
        actions={
          <Button icon={UserPlus} onClick={() => setOpen(true)}>
            Authorise a chair
          </Button>
        }
      >
        <div className={t.wrap}>
          <Table className={t.table}>
            <TableHead>
              <TableRow>
                <TableCell>Office</TableCell>
                <TableCell>Level</TableCell>
                <TableCell>Jurisdiction</TableCell>
                <TableCell>Reports to</TableCell>
                <TableCell className={t.num}>Departments</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => (
                <TableRow hover key={r.key}>
                  <TableCell>
                    <Person name={r.officer} designation={r.designation} />
                  </TableCell>
                  <TableCell>
                    <span className={s.role}>{r.level}</span>
                  </TableCell>
                  <TableCell>{r.jurisdiction}</TableCell>
                  <TableCell className="muted">{r.reportsTo}</TableCell>
                  <TableCell className={t.num}>{r.departments ?? "Not set up"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Authorise a chair"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!ok}
              onClick={async () => {
                if (!(await run(() => api("POST", "/admin/chairs", form)))) return;
                setForm(blank);
                setOpen(false);
                toast("Chair authorised. Set up the office on the server before its first meeting.");
              }}
            >
              Authorise
            </Button>
          </>
        }
      >
        <Input label="Officer" required value={form.officer} onChange={(e) => setForm({ ...form, officer: e.target.value })} />
        <Input label="Designation" required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
        <div className="grid cols-2" style={{ gap: 16 }}>
          <Select label="Level" options={LEVELS} value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} />
          <Select label="Reports to" options={["Chief Secretary", "Divisional Commissioner", "District Collector"]} value={form.reportsTo} onChange={(e) => setForm({ ...form, reportsTo: e.target.value })} />
        </div>
        <Input label="Jurisdiction" required value={form.jurisdiction} onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })} />
      </Modal>
    </>
  );
}
