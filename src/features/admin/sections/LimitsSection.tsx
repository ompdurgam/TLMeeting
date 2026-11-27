"use client";

import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { useState } from "react";
import Button from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Form";
import { Alert } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";
import t from "@/components/ui/Table.module.css";
import s from "@/features/admin/admin.module.css";
import { api } from "@/lib/apiClient";
import type { AdminData } from "@/types/portal";
import { useChange, usePortal } from "@/providers/PortalProvider";

export default function LimitsSection({ admin }: { admin: AdminData }) {
  const toast = useToast();
  const { demo } = usePortal();
  const [days, setDays] = useState(admin.limits.map((x) => x.days));
  const run = useChange();
  const bad = days.some((d) => !Number.isFinite(d) || d < 1);
  return (
    <>
      <Card pad={false} title="Default deadlines by source" subtitle="Used when the Chair does not set a date.">
        <div className={t.wrap}>
          <Table className={t.table}>
            <TableHead>
              <TableRow>
                <TableCell>Source</TableCell>
                <TableCell>Deadline (days)</TableCell>
                <TableCell>Reminders</TableCell>
                <TableCell>Escalate after</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {admin.limits.map((x, i) => (
                <TableRow hover key={x.source}>
                  <TableCell className="strong">{x.source}</TableCell>
                  <TableCell>
                    <input type="number" min={1} className={s.num} value={Number.isFinite(days[i]) ? days[i] : ""} aria-label={`${x.source} deadline in days`} aria-invalid={!(days[i] >= 1)} onChange={(e) => setDays(days.map((d, j) => (j === i ? parseInt(e.target.value, 10) : d)))} />
                  </TableCell>
                  <TableCell>{x.reminders}</TableCell>
                  <TableCell>{x.escalateAfter}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
      {/* Not stored yet: in the demonstration only */}
      {demo && <Card title="Meeting limits">
        <div className="grid cols-2" style={{ gap: 16 }}>
          <Input label="Update cut-off before each meeting" defaultValue="48 hours" />
          <Input label="Maximum extensions per item" type="number" min={0} defaultValue={2} />
        </div>
      </Card>}
      {bad && <Alert tone="error" title="Every deadline must be at least 1 day" />}
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <Button disabled={bad} onClick={async () => (await run(() => api("PUT", "/admin/limits", { limits: admin.limits.map((x, i) => ({ source: x.source, days: days[i] })) }))) && toast("Time-limit rules saved")}>
          Save changes
        </Button>
      </div>
    </>
  );
}
