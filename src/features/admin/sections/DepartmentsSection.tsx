"use client";

import { Modal } from "@/components/ui/Overlay";
import { Input } from "@/components/ui/Form";
import { useChange } from "@/providers/PortalProvider";
import { api } from "@/lib/apiClient";
import { useState } from "react";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { Pencil, Plus } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/providers/ToastProvider";
import t from "@/components/ui/Table.module.css";
import s from "@/features/admin/admin.module.css";
import type { AdminData } from "@/types/portal";

export default function DepartmentsSection({ admin }: { admin: AdminData }) {
  const toast = useToast();
  const { departments, departmentNames } = admin;
  const run = useChange();
  const [form, setForm] = useState<null | { id: string; name: string; nameHi: string; short: string; hod: string; nodal: string }>(null);
  const save = async () => {
    if (!form) return;
    const { id, ...body } = form;
    if (!(await run(() => (id ? api("PUT", `/admin/departments/${id}`, body) : api("POST", "/admin/departments", body))))) return;
    setForm(null);
    toast("Department saved");
  };
  return (
    <>
      <Card
        pad={false}
        title="Department master"
        subtitle={`${departments.length} departments`}
        actions={
          <Button variant="secondary" icon={Plus} onClick={() => setForm({ id: "", name: "", nameHi: "", short: "", hod: "", nodal: "" })}>
            Add department
          </Button>
        }
      >
        <div className={t.wrap}>
          <Table className={t.table}>
            <TableHead>
              <TableRow>
                <TableCell>Code</TableCell>
                <TableCell>Name (English)</TableCell>
                <TableCell>Name (Hindi)</TableCell>
                <TableCell>Colour</TableCell>
                <TableCell>Head of Department</TableCell>
                <TableCell>Nodal officer</TableCell>
                <TableCell>
                  <span className="sr-only">Edit</span>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {departments.map((d) => (
                <TableRow hover key={d.id}>
                  <TableCell className="mono strong">{d.short}</TableCell>
                  <TableCell>{d.name}</TableCell>
                  <TableCell lang="hi">{d.nameHi}</TableCell>
                  <TableCell>
                    <span className={s.swatch} style={{ background: d.color }} aria-hidden />
                  </TableCell>
                  <TableCell>{d.hod}</TableCell>
                  <TableCell>{d.nodal}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="s" icon={Pencil} aria-label={`Edit ${d.name}`} onClick={() => setForm({ id: d.id, name: d.name, nameHi: d.nameHi, short: d.short, hod: d.hod, nodal: d.nodal })} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
      <Modal
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit department" : "Add department"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setForm(null)}>
              Cancel
            </Button>
            <Button disabled={!form?.name.trim() || !form.short.trim() || !form.hod.trim()} onClick={save}>
              Save
            </Button>
          </>
        }
      >
        {form &&
          (
            [
              ["name", "Name (English)", 120],
              ["nameHi", "Name (Hindi)", 160],
              ["short", "Code", 60],
              ["hod", "Head of Department", 120],
              ["nodal", "Nodal officer", 120],
            ] as const
          ).map(([key, label, max]) => (
            <Input
              key={key}
              label={label}
              maxLength={max}
              value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              {...(key === "name" ? { list: "department-names", helper: "Pick from the department list, or type a name" } : {})}
            />
          ))}
        {/* Names this office does not have yet, plus the one being edited */}
        <datalist id="department-names">
          {departmentNames
            .filter((n) => n === form?.name || !departments.some((d) => d.name === n))
            .map((n) => (
              <option key={n} value={n} />
            ))}
        </datalist>
      </Modal>
    </>
  );
}
