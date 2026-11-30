"use client";

import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { useState } from "react";
import { Building2 } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, Person } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Form";
import DesignationInput from "@/components/ui/DesignationInput";
import { Alert, Modal } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";
import t from "@/components/ui/Table.module.css";
import s from "@/features/admin/admin.module.css";
import { api } from "@/lib/apiClient";
import type { AdminData } from "@/types/portal";
import { useChange } from "@/providers/PortalProvider";

const OFFICE_TYPES = [
  { label: "Chief Secretary", level: "State", reportsTo: "State Government", chairDes: "Chief Secretary" },
  { label: "Secretary", level: "Department", reportsTo: "Chief Secretary", chairDes: "Secretary" },
  { label: "Directorate", level: "Department group", reportsTo: "Secretary", chairDes: "Director" },
  { label: "District Collectorate", level: "District", reportsTo: "Divisional Commissioner", chairDes: "District Collector" },
  { label: "CEO (Zila Panchayat)", level: "Zila Panchayat", reportsTo: "District Collector", chairDes: "CEO, Zila Panchayat" },
] as const;

const DISTRICTS = [
  "Balod",
  "Baloda Bazar-Bhatapara",
  "Balrampur-Ramanujganj",
  "Bastar",
  "Bemetara",
  "Bijapur",
  "Bilaspur",
  "Dantewada",
  "Dhamtari",
  "Durg",
  "Gariaband",
  "Gaurela-Pendra-Marwahi",
  "Janjgir-Champa",
  "Jashpur",
  "Kabirdham",
  "Kanker",
  "Khairagarh-Chhuikhadan-Gandai",
  "Kondagaon",
  "Korba",
  "Koriya",
  "Mahasamund",
  "Manendragarh-Chirmiri-Bharatpur",
  "Mohla-Manpur-Ambagarh Chowki",
  "Mungeli",
  "Narayanpur",
  "Raigarh",
  "Raipur",
  "Rajnandgaon",
  "Sakti",
  "Sarangarh-Bilaigarh",
  "Sukma",
  "Surajpur",
  "Surguja",
  "Other",
] as const;

type CreatedCreds = {
  officeId: string;
  chair: { parichay: string; password: string } | null;
  section: { parichay: string; password: string } | null;
};

export default function OfficesSection({ admin }: { admin: AdminData }) {
  const toast = useToast();
  const run = useChange();
  const rows = admin.offices;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [customDistrict, setCustomDistrict] = useState(false);
  const [created, setCreated] = useState<CreatedCreds | null>(null);

  const blank = {
    officeType: "District Collectorate" as string,
    level: "District" as string,
    jurisdiction: "",
    reportsTo: "Divisional Commissioner",
    chairName: "",
    chairDesignation: "District Collector",
    chairId: "",
    chairEmail: "",
    chairMobile: "",
    sectionName: "",
    sectionDesignation: "Section Officer (TL Section)",
    sectionId: "",
    sectionEmail: "",
    sectionMobile: "",
  };
  const [form, setForm] = useState(blank);

  const idOk = (v: string) => /^[a-z][a-z0-9.]{2,59}$/.test(v.trim().toLowerCase());
  const ok =
    form.jurisdiction.trim() &&
    form.chairName.trim() &&
    form.chairDesignation.trim() &&
    idOk(form.chairId) &&
    form.sectionName.trim() &&
    form.sectionDesignation.trim() &&
    idOk(form.sectionId) &&
    form.chairId.trim().toLowerCase() !== form.sectionId.trim().toLowerCase();

  const pickType = (label: string) => {
    const t0 = OFFICE_TYPES.find((x) => x.label === label) ?? OFFICE_TYPES[3];
    setCustomDistrict(false);
    setForm((f) => ({
      ...f,
      officeType: t0.label,
      level: t0.level,
      jurisdiction: t0.level === "State" ? "Whole State" : "",
      reportsTo: t0.reportsTo,
      chairDesignation: t0.chairDes,
    }));
  };

  const isDistrictLevel = form.level === "District" || form.level === "Zila Panchayat";
  // Secretary and Directorate offices pick their department from master_department_names
  const isDepartmentLevel = form.level === "Department" || form.level === "Department group";

  const submit = async () => {
    setBusy(true);
    const res = await run(() =>
      api<CreatedCreds>("POST", "/admin/chairs", {
        officer: form.chairName.trim(),
        designation: form.chairDesignation.trim(),
        level: form.level,
        jurisdiction: form.jurisdiction.trim(),
        reportsTo: form.reportsTo.trim() || "State Government",
        chairUser: {
          parichay: form.chairId.trim().toLowerCase(),
          name: form.chairName.trim(),
          designation: form.chairDesignation.trim(),
          email: form.chairEmail.trim(),
          mobile: form.chairMobile.trim(),
        },
        sectionUser: {
          parichay: form.sectionId.trim().toLowerCase(),
          name: form.sectionName.trim(),
          designation: form.sectionDesignation.trim(),
          email: form.sectionEmail.trim(),
          mobile: form.sectionMobile.trim(),
        },
      }),
    );
    setBusy(false);
    if (!res) return;
    setOpen(false);
    setForm(blank);
    setCreated(res.data);
    toast("TL Office, Chair, and TL Manager created");
  };

  return (
    <>
      <Card
        pad={false}
        title="TL Offices (Environments)"
        subtitle="Create an independent TL environment for Chief Secretary, Secretary, Directorate, District Collectorate, or CEO (ZP) with its Chair and TL Manager (Steno)."
        actions={
          <Button icon={Building2} onClick={() => setOpen(true)}>
            Create TL office
          </Button>
        }
      >
        <div className={t.wrap}>
          <Table className={t.table}>
            <TableHead>
              <TableRow>
                <TableCell>Office / Chair</TableCell>
                <TableCell>Level</TableCell>
                <TableCell>Jurisdiction</TableCell>
                <TableCell>Reports to</TableCell>
                <TableCell className={t.num}>Participants</TableCell>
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
                  <TableCell className={t.num}>{r.departments ?? 0}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Modal
        open={open}
        onClose={() => !busy && setOpen(false)}
        title="Create TL Office (Environment)"
        footer={
          <>
            <Button variant="secondary" disabled={busy} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button icon={Building2} loading={busy} disabled={!ok} onClick={submit}>
              Create office &amp; accounts
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Office type"
              required
              options={OFFICE_TYPES.map((o) => o.label)}
              value={form.officeType}
              onChange={(e) => pickType(e.target.value)}
            />
            {isDistrictLevel ? (
              <Select
                label="District"
                required
                options={["", ...DISTRICTS]}
                value={customDistrict ? "Other" : form.jurisdiction}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === "Other") {
                    setCustomDistrict(true);
                    setForm({ ...form, jurisdiction: "" });
                  } else {
                    setCustomDistrict(false);
                    setForm({ ...form, jurisdiction: v });
                  }
                }}
              />
            ) : isDepartmentLevel ? (
              <Select
                label="Department"
                required
                options={["", ...admin.departmentNames, "Other"]}
                value={customDistrict ? "Other" : form.jurisdiction}
                onChange={(e) => {
                  const v = e.target.value;
                  setCustomDistrict(v === "Other");
                  setForm({ ...form, jurisdiction: v === "Other" ? "" : v });
                }}
              />
            ) : (
              <Input
                label="Jurisdiction"
                required
                maxLength={160}
                value={form.jurisdiction}
                onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })}
                placeholder="e.g. Whole State"
              />
            )}
          </div>
          {isDepartmentLevel && customDistrict && (
            <Input
              label={form.level === "Department group" ? "Directorate name" : "Department name"}
              required
              maxLength={160}
              value={form.jurisdiction}
              onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })}
              placeholder="Enter the name"
            />
          )}
          {isDistrictLevel && customDistrict && (
            <Input
              label="Custom district name"
              required
              maxLength={160}
              value={form.jurisdiction}
              onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })}
              placeholder="Enter district name"
            />
          )}
          <Input
            label="Reports to"
            required
            maxLength={120}
            value={form.reportsTo}
            onChange={(e) => setForm({ ...form, reportsTo: e.target.value })}
          />

          <div className="rounded-lg border border-bd bg-subtle/40 p-3 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-primary-700">1 · Chair Person Details</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Chair name"
                required
                maxLength={120}
                value={form.chairName}
                onChange={(e) => setForm({ ...form, chairName: e.target.value })}
                placeholder="Full name"
              />
              <DesignationInput
                label="Chair designation"
                required
                value={form.chairDesignation}
                onChange={(chairDesignation) => setForm({ ...form, chairDesignation })}
              />
              <Input
                label="Chair User ID"
                required
                maxLength={60}
                value={form.chairId}
                onChange={(e) => setForm({ ...form, chairId: e.target.value.toLowerCase().trim() })}
                placeholder="e.g. dc.raipur"
              />
              <Input
                label="Chair email (optional)"
                type="email"
                maxLength={160}
                value={form.chairEmail}
                onChange={(e) => setForm({ ...form, chairEmail: e.target.value })}
              />
              <Input
                label="Chair mobile number"
                type="tel"
                maxLength={20}
                value={form.chairMobile}
                onChange={(e) => setForm({ ...form, chairMobile: e.target.value })}
                placeholder="e.g. +91 9876543210"
              />
            </div>
          </div>

          <div className="rounded-lg border border-bd bg-subtle/40 p-3 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-primary-700">2 · TL Manager (Steno / TL Section)</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="TL Manager name"
                required
                maxLength={120}
                value={form.sectionName}
                onChange={(e) => setForm({ ...form, sectionName: e.target.value })}
                placeholder="Steno / Section Officer name"
              />
              <DesignationInput
                label="TL Manager designation"
                required
                value={form.sectionDesignation}
                onChange={(sectionDesignation) => setForm({ ...form, sectionDesignation })}
              />
              <Input
                label="TL Manager User ID"
                required
                maxLength={60}
                value={form.sectionId}
                onChange={(e) => setForm({ ...form, sectionId: e.target.value.toLowerCase().trim() })}
                placeholder="e.g. tl.raipur"
              />
              <Input
                label="TL Manager email (optional)"
                type="email"
                maxLength={160}
                value={form.sectionEmail}
                onChange={(e) => setForm({ ...form, sectionEmail: e.target.value })}
              />
              <Input
                label="TL Manager mobile number"
                type="tel"
                maxLength={20}
                value={form.sectionMobile}
                onChange={(e) => setForm({ ...form, sectionMobile: e.target.value })}
                placeholder="e.g. +91 9876543210"
              />
            </div>
          </div>

          <Alert tone="info" title="The TL Manager (Steno) will manage this office's participant departments & officers after signing in." />
        </div>
      </Modal>

      <Modal
        open={created !== null}
        onClose={() => setCreated(null)}
        size="s"
        title="TL Office & Credentials Created"
        footer={<Button onClick={() => setCreated(null)}>Done</Button>}
      >
        <div className="flex flex-col gap-3 text-sm">
          <p className="text-t2">
            Office ID: <strong className="font-mono text-t1">{created?.officeId}</strong>. Share these one-time passwords (must be changed on first sign-in):
          </p>
          {created?.chair && (
            <div className="rounded-lg border border-bd bg-subtle p-3">
              <p className="text-xs font-bold uppercase text-primary-700">Chair Login</p>
              <p className="font-mono text-t1">ID: {created.chair.parichay}</p>
              <p className="font-mono text-base font-bold text-t1 select-all">{created.chair.password}</p>
            </div>
          )}
          {created?.section && (
            <div className="rounded-lg border border-bd bg-subtle p-3">
              <p className="text-xs font-bold uppercase text-primary-700">TL Manager (Steno) Login</p>
              <p className="font-mono text-t1">ID: {created.section.parichay}</p>
              <p className="font-mono text-base font-bold text-t1 select-all">{created.section.password}</p>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
