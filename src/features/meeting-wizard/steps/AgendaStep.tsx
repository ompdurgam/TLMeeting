"use client";

import { ArrowDown, ArrowUp, GripVertical, Plus, Sparkles } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, Progress } from "@/components/ui/Card";
import { DeptTag } from "@/components/ui/Chips";
import { Input, Select, Textarea, Toggle } from "@/components/ui/Form";
import AiCard from "@/components/ui/AiCard";
import { useToast } from "@/providers/ToastProvider";
import { type Wizard } from "@/features/meeting-wizard/useMeetingWizard";

export default function AgendaStep({ wizard }: { wizard: Wizard }) {
  const {
    office,
    departments,
    suggestions,
    deptById,
    items,
    setItems,
    groupByDept,
    setGroupByDept,
    dragId,
    setDragId,
    manual,
    setManual,
    included,
    totalMin,
    DURATION,
    move,
    dropOn,
    ordered,
    perDept,
    ensureParticipant,
    officers,
  } = wizard;
  const toast = useToast();

  const includeWithParticipant = (deptId: string, baseMsg?: string) => {
    const addedDept = ensureParticipant(deptId);
    if (addedDept) {
      const d = deptById(deptId);
      const rep = officers[deptId]?.officer;
      toast(`${baseMsg ? `${baseMsg} · ` : ""}${d.short}${rep ? ` (${rep})` : ""} added to participants`);
    } else if (baseMsg) {
      toast(baseMsg);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      <div className="flex flex-col gap-6 lg:col-span-8 min-w-0">
        <Card
          title="A · Carried forward (Auto)"
          subtitle="Open and overdue action points. Drag to reorder, or use the arrows."
          actions={<Toggle label="Group by department" checked={groupByDept} onChange={setGroupByDept} />}
        >
          <ul className="space-y-2">
            {ordered.length === 0 && (
              <li className="rounded-lg border border-dashed border-bd bg-subtle/50 p-4 text-center text-xs text-t2">
                No open or overdue action points to carry forward yet. Add items manually below.
              </li>
            )}
            {ordered.map((i, idx) => {
              const d = deptById(i.dept);
              const tagCls =
                i.source === "AI"
                  ? "bg-ai-bg text-ai-text border-ai-border"
                  : i.source === "Manual"
                    ? "bg-st-due-bg text-st-due border-st-due/25"
                    : "bg-sunken text-t2 border-bd";
              return (
                <li
                  key={i.id}
                  draggable={!groupByDept}
                  onDragStart={() => setDragId(i.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => dropOn(i.id)}
                  className={`flex flex-wrap items-center gap-3 rounded-lg border p-3 transition-all ${
                    !i.include ? "border-bd/60 bg-sunken/40 opacity-60" : "border-bd bg-surface"
                  } ${dragId === i.id ? "ring-2 ring-primary-500/40" : ""}`}
                >
                  <GripVertical size={16} className="shrink-0 text-t3 cursor-grab" aria-hidden />
                  <input
                    type="checkbox"
                    checked={i.include}
                    aria-label={`Include ${i.title}`}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setItems(items.map((x) => (x.id === i.id ? { ...x, include: checked } : x)));
                      if (checked) includeWithParticipant(i.dept);
                    }}
                    className="h-4 w-4 rounded border-bd-strong accent-primary-600 cursor-pointer"
                  />
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary-50 text-xs font-bold text-primary-700 tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-sm font-semibold text-t1">{i.title}</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <DeptTag name={d.short} color={d.color} />
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium ${tagCls}`}
                      >
                        {i.source === "AI" ? (
                          <>
                            <Sparkles size={11} aria-hidden /> AI suggested
                          </>
                        ) : (
                          i.source
                        )}
                      </span>
                      <span className="font-mono text-[11px] text-t3">
                        {i.id.startsWith("AP") ? i.id : "New item"}
                      </span>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs text-t2">
                    <input
                      type="number"
                      min={1}
                      value={i.minutes}
                      aria-label="Minutes allotted"
                      onChange={(e) =>
                        setItems(items.map((x) => (x.id === i.id ? { ...x, minutes: Number(e.target.value) || 1 } : x)))
                      }
                      className="h-8 w-14 rounded-md border border-bd-strong bg-surface px-2 text-center text-xs font-semibold text-t1 tabular-nums"
                    />
                    min
                  </label>
                  {!groupByDept && (
                    <span className="inline-flex items-center gap-0.5">
                      <button
                        type="button"
                        aria-label="Move up"
                        onClick={() => move(i.id, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded text-t2 hover:bg-sunken hover:text-t1 cursor-pointer"
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        type="button"
                        aria-label="Move down"
                        onClick={() => move(i.id, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded text-t2 hover:bg-sunken hover:text-t1 cursor-pointer"
                      >
                        <ArrowDown size={15} />
                      </button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>

        {suggestions.length > 0 && (
          <Card
            title="B · AI-suggested items"
            ai
            subtitle="Found from patterns across previous meetings. Accept to add to the agenda."
          >
            <div className="flex flex-col gap-3">
              {suggestions.map((x) => (
                <AiCard
                  key={x.id}
                  kind={x.kind}
                  title={x.title}
                  confidence={x.confidence}
                  pct={x.pct}
                  onDecision={(d) => {
                    if (d !== "accepted") return;
                    setItems((l) =>
                      l.some((y) => y.id === x.id) ? l : [...l, { id: x.id, ...x.item, source: "AI", include: true }],
                    );
                    includeWithParticipant(x.item.dept, "AI item added to the agenda");
                  }}
                >
                  {x.text}
                </AiCard>
              ))}
            </div>
          </Card>
        )}

        <Card title="C · Add item manually">
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label="Title"
                  required
                  value={manual.title}
                  onChange={(e) => setManual({ ...manual, title: e.target.value })}
                  placeholder="e.g. Status of flood relief disbursement"
                />
              </div>
              <Select
                label="Department"
                options={departments.map((d) => d.name)}
                value={departments.find((d) => d.id === (manual.dept || departments[0]?.id))?.name ?? ""}
                onChange={(e) => setManual({ ...manual, dept: departments.find((d) => d.name === e.target.value)?.id ?? "" })}
              />
              <Input label="Related file no." placeholder={`${office.code}/TL/2026/0000`} />
              <Input
                label="Time allotted (minutes)"
                type="number"
                value={manual.minutes}
                onChange={(e) => setManual({ ...manual, minutes: e.target.value })}
              />
              <div className="sm:col-span-2">
                <Textarea label="Description" placeholder="Background and what the Chair should decide." />
              </div>
            </div>
            <div>
              <Button
                icon={Plus}
                disabled={!manual.title.trim() || !(manual.dept || departments[0]?.id)}
                onClick={() => {
                  const deptId = manual.dept || departments[0]?.id || "";
                  if (!deptId) return;
                  setItems([
                    ...items,
                    {
                      id: `MAN-${items.length}`,
                      title: manual.title,
                      dept: deptId,
                      minutes: Number(manual.minutes) || 5,
                      source: "Manual",
                      include: true,
                    },
                  ]);
                  setManual({ ...manual, title: "" });
                  includeWithParticipant(deptId, "Item added to the agenda");
                }}
              >
                Add to agenda
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <aside className="flex flex-col gap-6 lg:col-span-4 lg:sticky lg:top-24">
        <Card title="Time planned">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between">
              <span className={`text-2xl font-bold tabular-nums ${totalMin > DURATION ? "text-st-overdue" : "text-t1"}`}>
                {totalMin} min
              </span>
              <span className="text-sm text-t2">of {DURATION} min</span>
            </div>
            <Progress
              value={totalMin}
              max={DURATION}
              tone={totalMin > DURATION ? "overdue" : totalMin > DURATION * 0.9 ? "due" : "primary"}
              label="Time planned"
            />
            {totalMin > DURATION && (
              <span className="text-xs font-medium text-st-overdue">
                Over by {totalMin - DURATION} min — trim items or extend the meeting.
              </span>
            )}
            <span className="text-xs text-t2">{included.length} items included</span>
          </div>
        </Card>

        <Card title="Items per department">
          <ul className="divide-y divide-bd">
            {Object.entries(perDept)
              .sort((a, b) => b[1] - a[1])
              .map(([id, n]) => {
                const d = deptById(id);
                return (
                  <li key={id} className="flex items-center justify-between py-2 first:pt-0 last:pb-0 text-sm">
                    <DeptTag name={d.short} color={d.color} />
                    <strong className="tabular-nums text-t1">{n}</strong>
                  </li>
                );
              })}
          </ul>
        </Card>
      </aside>
    </div>
  );
}
