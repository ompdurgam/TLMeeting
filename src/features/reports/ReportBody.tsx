"use client";

import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { HeatMap, LineChart, StackedBars } from "@/components/charts/Charts";
import { Card, KpiCard, KpiRow } from "@/components/ui/Card";
import t from "@/components/ui/Table.module.css";
import { usePortal } from "@/providers/PortalProvider";
import { downloadCsv } from "@/lib/csv";
import type { PortalData } from "@/types/portal";
import { buildReport, snapshot } from "./buildReport";

export function exportReport(w: PortalData, id: string, dept: string, range: string) {
  const b = buildReport(w, id, dept, range);
  downloadCsv(`report-${id}.csv`, [b.head, ...b.rows]);
}

const rangeStart = (range: string, today: string) => (range === "month" ? `01${today.slice(2)}` : range === "quarter" ? `01-10-${today.slice(6)}` : `01-04-${today.slice(6)}`);

export default function ReportBody({ id, dept, range }: { id: string; dept: string; range: string }) {
  const w = usePortal();
  const b = buildReport(w, id, dept, range);
  const period = snapshot.includes(id) ? `Position on ${w.today.date}` : `${rangeStart(range, w.today.date)} to ${w.today.date}`;
  return (
    <>
      {b.kpis && (
        <KpiRow>
          {b.kpis.map(([l, v]) => (
            <KpiCard key={l} label={l} value={v} />
          ))}
        </KpiRow>
      )}
      {b.charts.length > 0 && (
        <div className={b.charts.length > 1 ? "grid cols-2" : "grid"}>
          {b.charts.map((c) => (
            <Card key={c.title} title={c.title} subtitle={c.kind === "line" ? `Last ${c.labels.length} meetings` : period}>
              {c.kind === "bars" ? <StackedBars title={c.title} series={c.series} rows={c.rows} /> : c.kind === "line" ? <LineChart title={c.title} labels={c.labels} series={c.series} /> : <HeatMap title={c.title} cols={c.cols} rows={c.rows} />}
            </Card>
          ))}
        </div>
      )}
      <Card title="Data" subtitle={`${b.rows.length} rows · ${period} · sample data`} pad={false}>
        {b.rows.length === 0 ? (
          <p className="body-m muted" style={{ padding: 20 }}>
            No records match this department and period.
          </p>
        ) : (
          <div className={t.wrap} tabIndex={0} role="region" aria-label="Report">
            <Table className={t.table}>
              <TableHead>
                <TableRow>
                  {b.head.map((h, i) => (
                    <TableCell key={h} className={typeof b.rows[0][i] === "number" ? t.num : undefined}>
                      {h}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {b.rows.map((r, i) => (
                  <TableRow hover key={i}>
                    {r.map((c, j) => (
                      <TableCell key={j} className={typeof c === "number" ? t.num : undefined}>
                        {c}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </>
  );
}
