"use client";

import { toIso } from "@/lib/dates";
import { Card } from "@/components/ui/Card";
import { Checkbox, Input, Select, Toggle } from "@/components/ui/Form";
import { Tabs } from "@/components/ui/Overlay";
import { DURATIONS, type Wizard } from "@/features/meeting-wizard/useMeetingWizard";

export default function DetailsStep({ wizard }: { wizard: Wizard }) {
  const {
    demo,
    office,
    isState,
    today,
    no,
    title,
    setTitle,
    chair,
    setChair,
    date,
    setDate,
    time,
    setTime,
    duration,
    setDuration,
    venue,
    setVenue,
    hybrid,
    setHybrid,
    vcLink,
    setVcLink,
    confidential,
    setConfidential,
  } = wizard;

  return (
    <Card title="Meeting details" subtitle="Fields marked * are required.">
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input
              label="Title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              error={title.trim() ? undefined : "Enter a title"}
            />
          </div>
          <Input label="Meeting number" value={String(no)} readOnly helper="Assigned automatically" />
          <Select
            label="Chair"
            required
            options={isState ? ["Chief Secretary", "Additional Chief Secretary", "Principal Secretary"] : [office.designation]}
            value={chair}
            onChange={(e) => setChair(e.target.value)}
          />
          <Input
            label="Date"
            required
            type="date"
            min={toIso(today.date)}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            error={!date || date < toIso(today.date) ? `Choose a date from ${today.date} onwards` : undefined}
          />
          <Input label="Start time" required type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          <Select
            label="Expected duration"
            options={Object.keys(DURATIONS)}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
          <Select label="Venue" required options={office.venues} value={venue} onChange={(e) => setVenue(e.target.value)} />
        </div>

        <div className="flex flex-col gap-4 rounded-lg border border-bd bg-subtle/50 p-4">
          <Toggle
            label="Hybrid meeting"
            description="Officers can join by video conference"
            checked={hybrid}
            onChange={setHybrid}
          />
          {hybrid && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select label="VC platform" options={["BharatVC", "Google Meet", "Webex"]} />
              <Input
                label="Meeting link"
                type="url"
                placeholder="https://"
                maxLength={300}
                helper="Shown as Join Meeting on the Chair’s dashboard"
                error={vcLink && !vcLink.startsWith("https://") ? "Must start with https://" : undefined}
                value={vcLink}
                onChange={(e) => setVcLink(e.target.value.trim())}
              />
            </div>
          )}
        </div>

        {demo && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Recurrence"
              options={["None", "Weekly · Tuesday", "Fortnightly · Tuesday", "Monthly · 4th Tuesday"]}
            />
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-t1">Confidentiality level</span>
              <Tabs
                variant="segmented"
                tabs={[
                  { id: "normal", label: "Normal" },
                  { id: "restricted", label: "Restricted" },
                ]}
                value={confidential}
                onChange={setConfidential}
              />
              {confidential === "restricted" && (
                <span className="text-xs text-t2">Transcript visible only to the Chair and TL Section.</span>
              )}
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs font-semibold text-t1">Language(s) spoken</span>
              <div className="flex flex-wrap gap-4">
                <Checkbox label="English" defaultChecked />
                <Checkbox label="Hindi" defaultChecked />
                <Checkbox label="Mixed" />
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
