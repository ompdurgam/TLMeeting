import { CheckCircle2, RefreshCw } from "@/components/icons";

/** Whether an agenda item has been updated for the next meeting. */
export default function UpdateBadge({ updated }: { updated: boolean }) {
  return updated ? (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-st-completed-bg px-2.5 py-0.5 text-xs font-semibold text-st-completed">
      <CheckCircle2 size={13} aria-hidden /> Updated
    </span>
  ) : (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-st-due-bg px-2.5 py-0.5 text-xs font-semibold text-st-due">
      <RefreshCw size={13} aria-hidden /> Not updated
    </span>
  );
}
