"use client";

import { Alert } from "@/components/ui/Overlay";
import Summary from "@/features/meeting-wizard/steps/Summary";
import { type Wizard } from "@/features/meeting-wizard/useMeetingWizard";

export default function ReviewStep({ wizard }: { wizard: Wizard }) {
  const { demo, warnings, setStep, no, title, chair, duration, venue, hybrid, confidential, selected, attendance, channels, included, totalMin, DURATION, dmy, at, weekday, cutoff, problems, noWhatsApp } = wizard;
  return (
    <>
          {problems.length > 0 && (
            <Alert tone="error" title="Cannot publish yet">
              <ul style={{ paddingLeft: 18 }}>
                {problems.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </Alert>
          )}
          {(noWhatsApp.length > 0 || totalMin > DURATION || warnings.length > 0) && <Alert tone="warning" title="Check before publishing">
            <ul style={{ paddingLeft: 18 }}>
              {noWhatsApp.length > 0 && <li>{noWhatsApp.length} officers have no WhatsApp number — they will get SMS and email only.</li>}
              {totalMin > DURATION && <li>The agenda is {totalMin - DURATION} minutes over the planned duration.</li>}
              {warnings.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Alert>}
          <div className="grid cols-2">
            <Summary title="Details" onEdit={() => setStep(0)} rows={[["Title", title], ["Number", `#${no}`], ["Chair", chair], ["When", `${weekday}, ${dmy}, ${at} · ${duration}`], ["Venue", `${venue}${hybrid ? " + video conference" : ""}`], ...(demo ? ([["Confidentiality", confidential === "normal" ? "Normal" : "Restricted"]] as [string, string][]) : [])]} />
            <Summary title="Participants" onEdit={() => setStep(1)} rows={[["Departments", `${selected.length} selected`], ["Officers", String(selected.length)], ["Attendance", attendance === "mandatory" ? "Mandatory" : "Optional"]]} />
            <Summary title="Agenda" onEdit={() => setStep(2)} rows={[["Items", `${included.length} (${included.filter((i) => i.source === "Auto").length} carried forward, ${included.filter((i) => i.source === "AI").length} AI-suggested, ${included.filter((i) => i.source === "Manual").length} manual)`], ["Time planned", `${totalMin} of ${DURATION} minutes`]]} />
            <Summary title="Reminders" onEdit={() => setStep(3)} rows={[["Cut-off", cutoff], ...((demo ? [["Schedule", "3 days before · 1 day before · morning of meeting"], ["Channels", (Object.keys(channels) as (keyof typeof channels)[]).filter((c) => channels[c]).join(", ")]] : [["Channels", "Portal"]]) as [string, string][])]} />
          </div>
        </>
  );
}
