"use client";

import { CheckCircle2 } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DeptTag } from "@/components/ui/Chips";
import { Alert, Tabs } from "@/components/ui/Overlay";
import { type Wizard } from "@/features/meeting-wizard/useMeetingWizard";

export default function ParticipantsStep({ wizard }: { wizard: Wizard }) {
  const { departments, deptById, officers, selected, setSelected, attendance, setAttendance, noWhatsApp } = wizard;

  return (
    <Card
      title="Participants"
      subtitle="Choose departments; nodal officers and verified contacts fill in automatically."
      actions={
        <Button
          size="s"
          variant="ghost"
          onClick={() => setSelected(selected.length === departments.length ? [] : departments.map((d) => d.id))}
        >
          {selected.length === departments.length ? "Clear all" : "Select all departments"}
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Departments">
          {departments.map((d) => {
            const on = selected.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={on}
                onClick={() => setSelected(on ? selected.filter((x) => x !== d.id) : [...selected, d.id])}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  on
                    ? "border-primary-600 bg-primary-50 text-primary-700 font-semibold"
                    : "border-bd bg-surface text-t2 hover:bg-subtle"
                }`}
              >
                <span className="h-2 w-2 rounded-full shrink-0" style={{ background: d.color }} />
                {d.short}
                {on && <CheckCircle2 size={13} aria-hidden />}
              </button>
            );
          })}
        </div>

        {noWhatsApp.length > 0 && (
          <Alert tone="warning" title={`${noWhatsApp.length} officers have no WhatsApp number`}>
            They will get SMS and email only. Add a WhatsApp number to send rich reminders.
          </Alert>
        )}

        <div className="overflow-x-auto rounded-lg border border-bd">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-bd bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-t2">
              <tr>
                <th className="px-4 py-2.5">Department</th>
                <th className="px-4 py-2.5">Nodal officer</th>
                <th className="px-4 py-2.5">Designation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bd">
              {selected.map((id) => {
                const d = deptById(id);
                const o = officers[id];
                return (
                  <tr key={id} className="hover:bg-subtle/50">
                    <td className="px-4 py-2.5">
                      <DeptTag name={d.short} color={d.color} />
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-t1">{o.officer}</td>
                    <td className="px-4 py-2.5 text-t2">{o.designation}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-t1">Attendance expectation</span>
          <Tabs
            variant="segmented"
            tabs={[
              { id: "mandatory", label: "Mandatory" },
              { id: "optional", label: "Optional" },
            ]}
            value={attendance}
            onChange={setAttendance}
          />
        </div>
      </div>
    </Card>
  );
}
