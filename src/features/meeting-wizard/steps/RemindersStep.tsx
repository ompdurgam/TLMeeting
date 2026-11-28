"use client";

import { toIso } from "@/lib/dates";
import { Card } from "@/components/ui/Card";
import { Checkbox, Input } from "@/components/ui/Form";
import { Tabs } from "@/components/ui/Overlay";
import { Channel, WhatsAppPreview } from "@/components/ui/Extras";
import { type Wizard } from "@/features/meeting-wizard/useMeetingWizard";

export default function RemindersStep({ wizard }: { wizard: Wizard }) {
  const { demo, office, recipient, venue, hybrid, channels, setChannels, msgLang, setMsgLang, included, dmy, back, at, cutoff } =
    wizard;
  const count = Math.max(1, included.filter((x) => x.dept === recipient?.id).length);

  if (!demo) {
    return (
      <Card title="Department update cut-off" subtitle="Two days before the meeting, at 05:00 PM">
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Cut-off date" type="date" value={toIso(back(2))} readOnly disabled />
            <Input label="Cut-off time" type="time" value="17:00" readOnly disabled />
          </div>
          <p className="text-sm text-t2">Departments are notified in the portal when the meeting is published.</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-6 lg:col-span-7">
        <Card title="Department update cut-off">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Cut-off date" required type="date" defaultValue={toIso(back(2))} />
            <Input label="Cut-off time" required type="time" defaultValue="17:00" />
          </div>
        </Card>

        <Card title="Reminder schedule">
          <div className="flex flex-col gap-2.5">
            <Checkbox label={`3 days before (${back(3)}, ${at})`} defaultChecked />
            <Checkbox label={`1 day before (${back(1)}, ${at})`} defaultChecked />
            <Checkbox label={`Morning of meeting (${dmy}, 08:00 AM)`} defaultChecked />
            <Checkbox label={`1 hour before the meeting (${dmy})`} />
          </div>
        </Card>

        <Card title="Channels">
          <div className="flex flex-wrap gap-2.5">
            {(Object.keys(channels) as (keyof typeof channels)[]).map((c) => (
              <label
                key={c}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${channels[c]
                    ? "border-primary-600 bg-primary-50 text-primary-700 font-semibold"
                    : "border-bd bg-surface text-t2 hover:bg-subtle"
                  }`}
              >
                <input
                  type="checkbox"
                  checked={channels[c]}
                  onChange={(e) => setChannels({ ...channels, [c]: e.target.checked })}
                  className="h-3.5 w-3.5 accent-primary-600"
                />
                <Channel name={c} />
                {c === "IVR" && <span className="text-[11px] text-t3">non-responders only</span>}
              </label>
            ))}
          </div>
        </Card>

        <Card title="Message language">
          <Tabs
            variant="segmented"
            tabs={[
              { id: "en", label: "English" },
              { id: "state", label: "Hindi" },
              { id: "both", label: "Both" },
            ]}
            value={msgLang}
            onChange={setMsgLang}
          />
        </Card>
      </div>

      <div className="flex flex-col gap-6 lg:col-span-5">
        <Card title="WhatsApp preview" subtitle={`Personalised for ${recipient?.hod ?? "Participant"}`}>
          <WhatsAppPreview
            text={
              msgLang === "state"
                ? `नमस्कार ${recipient?.hod ?? "महोदय"}, ${office.designation} की अध्यक्षता में ${office.meetingName} ${dmy}, ${at} को ${venue} में है। आपके विभाग के ${count} एजेंडा बिंदु हैं। कृपया ${cutoff} से पहले अद्यतन जमा करें।`
                : `Namaskar ${recipient?.hod ?? "Officer"}, ${office.meetingName} chaired by the ${office.designation} is on ${dmy}, ${at} at ${venue}${hybrid ? " / VC link" : ""
                }. Your department has ${count} agenda items. Please submit status updates before ${cutoff}.${msgLang === "both" ? "\n\n[नमस्कार … राज्य भाषा संस्करण]" : ""
                }`
            }
            buttons={["View my agenda", "Update status"]}
          />
        </Card>

        <Card title="SMS preview" subtitle="DLT-registered, one-way">
          <div className="mb-2 rounded-lg border border-bd bg-subtle p-3 font-mono text-xs text-t1">
            TL Meeting on {dmy} {at}, {venue}. Your agenda: [link]. Update by {back(2)} 5PM. -GOVT[State]
          </div>
          <span className="text-xs text-t3">DLT Template ID: 1107XXXXXXXXXXXX · Sender ID: GOVSTA</span>
        </Card>
      </div>
    </div>
  );
}
