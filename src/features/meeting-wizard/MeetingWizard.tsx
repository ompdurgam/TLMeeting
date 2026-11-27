"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Send } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Overlay";
import { Stepper } from "@/components/ui/Extras";
import DetailsStep from "./steps/DetailsStep";
import ParticipantsStep from "./steps/ParticipantsStep";
import AgendaStep from "./steps/AgendaStep";
import RemindersStep from "./steps/RemindersStep";
import ReviewStep from "./steps/ReviewStep";
import { STEPS, useMeetingWizard } from "./useMeetingWizard";

export default function MeetingWizard() {
  const router = useRouter();
  const wizard = useMeetingWizard();
  const { next, step, setStep, published, editing, no, selected, problems, publish } = wizard;

  return (
    <div className="flex flex-col gap-6 pb-20">
      <PageHeader
        crumbs={[{ label: "Meetings", href: "/meetings" }, { label: "Create TL Meeting" }]}
        title={editing ? `Edit TL Meeting #${next.no}` : "Create TL Meeting"}
        description={`Meeting #${no} · Only published meetings notify participants.`}
      />

      <Card>
        <Stepper steps={STEPS} current={step} onSelect={setStep} />
      </Card>

      {step === 0 && <DetailsStep wizard={wizard} />}
      {step === 1 && <ParticipantsStep wizard={wizard} />}
      {step === 2 && <AgendaStep wizard={wizard} />}
      {step === 3 && <RemindersStep wizard={wizard} />}
      {step === 4 && <ReviewStep wizard={wizard} />}

      {/* Sticky footer */}
      <div className="sticky bottom-3 z-20 flex items-center justify-between gap-4 rounded-lg border border-bd bg-surface/95 px-5 py-3 shadow-md backdrop-blur">
        <Button variant="ghost" icon={ArrowLeft} disabled={step === 0} onClick={() => setStep(step - 1)}>
          Back
        </Button>
        <span className="flex-1 text-center text-xs font-medium text-t2">
          Step {step + 1} of {STEPS.length} · {STEPS[step]}
        </span>
        {step < STEPS.length - 1 ? (
          <Button iconRight={ArrowRight} onClick={() => setStep(step + 1)}>
            Next
          </Button>
        ) : (
          <Button icon={Send} disabled={problems.length > 0} onClick={publish}>
            Publish Meeting
          </Button>
        )}
      </div>

      <Modal
        open={published !== null}
        onClose={() => router.push(`/meetings?published=${no}`)}
        title="Meeting scheduled"
        size="s"
        footer={
          <Button iconRight={ArrowRight} onClick={() => router.push(`/meetings?published=${no}`)}>
            Go to meetings
          </Button>
        }
      >
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-st-completed-bg text-st-completed">
            <CheckCircle2 size={32} aria-hidden />
          </span>
          <p className="text-base font-bold text-t1">TL Meeting #{no} is published</p>
          <p className="text-sm text-t2">{`${selected.length} departments were notified in the portal.`}</p>
        </div>
      </Modal>
    </div>
  );
}
