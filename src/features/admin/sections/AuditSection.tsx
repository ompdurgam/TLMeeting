"use client";

import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { useState } from "react";
import { Download } from "@/components/icons";
import { downloadCsv } from "@/lib/csv";
import Button from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SearchInput } from "@/components/ui/Form";
import t from "@/components/ui/Table.module.css";
import s from "@/features/admin/admin.module.css";
import type { AdminData } from "@/types/portal";

export default function AuditSection({ admin }: { admin: AdminData }) {
  const [q, setQ] = useState("");
  const all = admin.audit.map((a) => [a.at, a.who, a.what, a.target, a.before ?? "—", a.after ?? "—", a.ip ?? "this portal"]);
  const rows = all.filter((r) => r.join(" ").toLowerCase().includes(q.toLowerCase()));
  const head = ["Date and time", "User", "Action", "Record", "Before", "After", "IP"];
  return (
    <Card pad={false}>
      <div className={s.toolbar}>
        <div className={s.search}>
          <SearchInput placeholder="Search user, action or record" value={q} onChange={setQ} />
        </div>
        <div className={s.end}>
          <Button variant="secondary" icon={Download} onClick={() => downloadCsv("audit-log.csv", [head, ...rows])}>
            Export
          </Button>
        </div>
      </div>
      <div className={t.wrap} tabIndex={0} role="region" aria-label="Audit log">
        <Table className={t.table}>
          <TableHead>
            <TableRow>
              {head.map((h) => (
                <TableCell key={h}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r, i) => (
              <TableRow hover key={i}>
                <TableCell style={{ whiteSpace: "nowrap" }}>{r[0]}</TableCell>
                <TableCell>{r[1]}</TableCell>
                <TableCell className="strong">{r[2]}</TableCell>
                <TableCell>{r[3]}</TableCell>
                <TableCell className="muted">{r[4]}</TableCell>
                <TableCell>{r[5]}</TableCell>
                <TableCell className="mono muted">{r[6]}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {rows.length === 0 && <p className="body-m muted" style={{ padding: 20 }}>No entries match.</p>}
    </Card>
  );
}
