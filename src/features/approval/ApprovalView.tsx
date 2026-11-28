"use client";

import { toDmy } from "@/lib/dates";
import { useChange, usePortal } from "@/providers/PortalProvider";
import { api } from "@/lib/apiClient";
import { Fragment, useEffect, useState } from "react";
import {
  BadgeCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileSignature,
  Loader2,
  MessageSquare,
  Minus,
  PenLine,
  Plus,
  Send,
  Undo2,
} from "@/components/icons";
import Button from "@/components/ui/Button";
import { Avatar, Card, PageHeader } from "@/components/ui/Card";
import { DeptTag, MeetingStatusChip } from "@/components/ui/Chips";
import { Input, Textarea } from "@/components/ui/Form";
import { Alert, Modal } from "@/components/ui/Overlay";
import { useToast } from "@/providers/ToastProvider";

type Stage = "review" | "signed" | "sending" | "sent";

export default function Approval() {
  const {
    demo,
    office,
    last,
    isState,
    departments,
    rows,
    changes,
    paras,
    comments,
    proceedings,
    content,
    audit,
    today,
    deptById,
  } = usePortal();
  const doc = demo ? content.proceedingsDocument : undefined;
  const at = (what: string) =>
    audit.find((e) => e.target === `Meeting #${last.no}` && e.what.startsWith(what))?.at ?? today.date;
  const signedAt = at("Approved and signed");
  const run = useChange();
  const toast = useToast();
  const perDept =
    content.perDepartment ??
    departments.map((d) => ({ id: d.id, n: rows.filter((r) => r.dept === d.id).length })).filter((x) => x.n);
  const [stage, setStage] = useState<Stage>("review");
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [draft, setDraft] = useState("");
  const [signOpen, setSignOpen] = useState(false);
  const [signStep, setSignStep] = useState<"choose" | "signing" | "done">("choose");
  const [password, setPassword] = useState("");
  const [changesOpen, setChangesOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnNote, setReturnNote] = useState("");

  useEffect(() => {
    if (proceedings === "issued") setStage((x) => (x === "review" ? "sent" : x));
    else if (proceedings === "signed") setStage((x) => (x === "review" && !signOpen ? "signed" : x));
  }, [proceedings, signOpen]);

  const issue = async () => {
    setStage("sending");
    const done = await run(() => api("POST", "/proceedings/step", { step: "issue" }));
    setStage(done ? "sent" : "signed");
  };

  const sign = async () => {
    setSignStep("signing");
    const done = await run(() => api("POST", "/proceedings/step", { step: "sign", password }));
    setPassword("");
    setSignStep(done ? "done" : "choose");
  };

  if (stage === "signed" || stage === "sending" || stage === "sent") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          crumbs={[{ label: "Approvals", href: "/chair" }, { label: `Issue proceedings · #${last.no}` }]}
          title={`Issue proceedings · #${last.no}`}
          status={<MeetingStatusChip status={stage === "sent" ? "Proceedings Issued" : "Awaiting Chair Approval"} />}
          description="Each department receives only its own action points and the approved common decisions."
        />
        <Alert tone="success" title={`Approved by ${office.designation} · ${signedAt}`}>
          The approval and a fingerprint of the document are in the audit log. It is not an Aadhaar or DSC signature.
        </Alert>

        {stage === "signed" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <Card title="Departments" subtitle="Each is notified in the portal.">
                <h3 className="mb-3 text-sm font-semibold text-t1">Per-department preview</h3>
                <ul className="divide-y divide-bd">
                  {perDept.map((p) => {
                    const d = deptById(p.id);
                    return (
                      <li key={p.id} className="flex flex-wrap items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                        <DeptTag name={d.short} color={d.color} />
                        <span className="flex-1 text-sm text-t1">
                          {d.short} will receive <strong>{p.n} action points</strong>
                        </span>
                        <span className="text-xs text-t2">HoD + nodal officer</span>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            </div>
            <div className="lg:col-span-4">
              <Card title="Ready to issue">
                <div className="flex flex-col gap-3">
                  <p className="text-sm font-medium text-t1">{`${perDept.length} departments · ${rows.length} action points`}</p>
                  <p className="text-xs text-t2">Issuing creates the action points and cannot be undone.</p>
                  <Button size="l" icon={Send} full onClick={issue}>
                    Issue proceedings
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        )}

        {stage === "sending" && (
          <Card title="Sending…">
            <p className="flex items-center gap-2 text-sm text-t2">
              <Loader2 size={15} className="animate-spin" aria-hidden /> Creating the action points…
            </p>
          </Card>
        )}

        {stage === "sent" && (
          <Card title="Proceedings issued" subtitle={`Issued ${at("Proceedings issued")}`}>
            <p className="mb-4 text-sm text-t1">
              {`${perDept.length} departments were notified in the portal. Their action points are now live in the TL Register.`}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button href="/actions">Open TL Register</Button>
              <Button variant="secondary" onClick={() => window.print()}>
                Print / save PDF
              </Button>
              <Button variant="ghost" href="/notifications">
                View delivery log
              </Button>
            </div>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[{ label: "Command Center", href: "/chair" }, { label: `Approve proceedings · #${last.no}` }]}
        title={`Approve proceedings · #${last.no}`}
        status={<MeetingStatusChip status="Awaiting Chair Approval" />}
        description={`${office.meetingName} · ${last.date} · Reviewed by ${office.section.officer}, TL Section`}
      />

      {proceedings === "review" && (
        <Alert tone="info" title="Not ready to sign">
          The Meeting Section is still verifying this draft. You can read and comment on it; signing opens when it is
          sent to you.
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Document Preview */}
        <section
          aria-label="Document preview"
          className="flex flex-col overflow-hidden rounded-2xl border border-bd bg-sunken/70 shadow-xs lg:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-bd bg-surface px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <Button
                size="s"
                variant="ghost"
                icon={ChevronLeft}
                aria-label="Previous page"
                disabled={page === 1}
                onClick={() => setPage(1)}
              />
              <span className="text-xs font-medium text-t2">
                Page <strong className="text-t1">{page}</strong> of 2
              </span>
              <Button
                size="s"
                variant="ghost"
                icon={ChevronRight}
                aria-label="Next page"
                disabled={page === 2}
                onClick={() => setPage(2)}
              />
            </div>
            <div className="flex items-center gap-1">
              <Button
                size="s"
                variant="ghost"
                icon={Minus}
                aria-label="Zoom out"
                onClick={() => setZoom(Math.max(70, zoom - 10))}
              />
              <span className="w-12 text-center font-mono text-xs text-t1 tabular-nums">{zoom}%</span>
              <Button
                size="s"
                variant="ghost"
                icon={Plus}
                aria-label="Zoom in"
                onClick={() => setZoom(Math.min(140, zoom + 10))}
              />
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Document"
            className="flex items-start justify-center overflow-auto p-6 sm:p-8 max-h-[78vh]"
          >
            <article
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top center" }}
              className="w-full max-w-[210mm] min-h-[60vh] sm:min-h-[297mm] h-fit shrink-0 rounded-sm border border-bd bg-surface p-5 text-sm leading-relaxed text-t1 shadow-md sm:p-14 print:border-0 print:shadow-none"
            >
              {page === 1 ? (
                <div className="space-y-4">
                  <header className="flex items-center gap-3 border-b-2 border-primary-600 pb-4">
                    <span className="text-2xl text-primary-600" aria-hidden>
                      ☸
                    </span>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-primary-600">
                        {isState ? "GOVERNMENT OF [STATE]" : office.org}
                      </p>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-t2">
                        {isState ? "SECRETARIAT · TL SECTION" : "TL Section"}
                      </p>
                    </div>
                  </header>
                  <p className="flex justify-between text-xs font-medium text-t2">
                    <span>{`File No. ${office.code}/MEET/2026/0${last.no}`}</span>
                    <span>{`Dated: ${last.date}`}</span>
                  </p>
                  <h2 className="text-center text-base font-bold uppercase tracking-wide text-t1 pt-2">
                    {isState
                      ? `PROCEEDINGS OF THE TL REVIEW MEETING #${last.no}`
                      : `Proceedings of the ${office.meetingName} #${last.no}`}
                  </h2>
                  <p>{`Held on ${last.date} at ${last.time} in ${last.venue}, under the chairmanship of the ${office.designation}.`}</p>
                  <h3 className="font-bold text-t1 pt-2">1. Attendance</h3>
                  <p>
                    {doc?.attendance ?? "Officers of all departments attended. The attendance list is at Annexure I."}
                  </p>
                  <h3 className="font-bold text-t1 pt-2">2. Summary</h3>
                  {doc ? (
                    <>
                      <p>{doc.summary}</p>
                      {doc.items.map((item) => (
                        <Fragment key={item.heading}>
                          <h3 className="font-bold text-t1 pt-2">{item.heading}</h3>
                          <p>
                            {item.parts.map(([text, changed]) => (
                              <Fragment key={text}>
                                {changed ? (
                                  <mark className="rounded bg-st-due-bg px-1 text-t1">{text}</mark>
                                ) : (
                                  text
                                )}{" "}
                              </Fragment>
                            ))}
                          </p>
                        </Fragment>
                      ))}
                    </>
                  ) : (
                    paras
                      .filter((p) => p.state !== "rejected")
                      .map((p, i) => (
                        <Fragment key={p.id}>
                          {i > 0 && (
                            <h3 className="font-bold text-t1 pt-2">
                              {i + 2}. {p.section}
                            </h3>
                          )}
                          <p>{p.text}</p>
                        </Fragment>
                      ))
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <h3 className="font-bold text-t1">5. Department-wise action points</h3>
                  <div className="overflow-x-auto rounded-lg border border-bd">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-bd bg-subtle text-t2">
                        <tr>
                          <th className="px-3 py-2">S.No.</th>
                          <th className="px-3 py-2">Action</th>
                          <th className="px-3 py-2">Department</th>
                          <th className="px-3 py-2">Deadline</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-bd">
                        {(
                          doc?.actions ??
                          rows.map((r) => [
                            r.action,
                            r.dept ? deptById(r.dept).short : "—",
                            r.deadline ? toDmy(r.deadline) : "—",
                          ])
                        ).map((r, i) => (
                          <tr key={i}>
                            <td className="px-3 py-2 tabular-nums">{i + 1}</td>
                            <td className="px-3 py-2">{r[0]}</td>
                            <td className="px-3 py-2 whitespace-nowrap">{r[1]}</td>
                            <td className="px-3 py-2 whitespace-nowrap tabular-nums">{r[2]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {doc && <p className="text-xs text-t2 italic">{doc.more}</p>}
                  <div className="mt-10 flex flex-col items-end gap-2 pt-8 text-right text-xs">
                    <span className="font-bold text-t1">
                      {isState ? "Chief Secretary, Government of [State]" : `${office.designation}, ${office.jurisdiction}`}
                    </span>
                    <div className="rounded-lg border border-dashed border-bd-strong bg-subtle px-4 py-2 text-t2">
                      Approval is recorded in the portal
                    </div>
                  </div>
                </div>
              )}
            </article>
          </div>
        </section>

        {/* Right Side Panel */}
        <aside className="flex flex-col gap-5 lg:col-span-4">
          <Card
            title="Changes by reviewer"
            subtitle="Compared with the AI draft"
            actions={
              <Button size="s" variant="ghost" onClick={() => setChangesOpen(!changesOpen)}>
                {changesOpen ? "Hide" : "Show all"}
              </Button>
            }
          >
            <ul className="space-y-2.5">
              {(changesOpen ? changes : changes.slice(0, 2)).map((c) => (
                <li key={c.text} className="flex items-start gap-2 text-xs">
                  <span className="shrink-0 rounded bg-st-due-bg px-1.5 py-0.5 font-semibold text-st-due">
                    {c.kind}
                  </span>
                  <span className="text-t1">{c.text}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-t3">Edited text is highlighted in the document.</p>
          </Card>

          <Card title="Comments" actions={<MessageSquare size={16} className="text-t3" aria-hidden />}>
            <ul className="mb-4 space-y-3">
              {comments.map((c, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <Avatar name={c.who} size={28} />
                  <div className="flex flex-col gap-0.5 text-xs">
                    <span className="font-semibold text-t1">
                      {c.who} <span className="font-normal text-t3">· {c.time}</span>
                    </span>
                    <span className="text-t2">{c.text}</span>
                  </div>
                </li>
              ))}
            </ul>
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                run(() => api("POST", "/proceedings/comments", { text: draft.trim() })).then(
                  (ok) => ok && setDraft(""),
                );
              }}
            >
              <textarea
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Add a comment for the TL Section"
                aria-label="Add a comment"
                className="w-full rounded-lg border border-bd-strong bg-surface px-3 py-2 text-xs text-t1 placeholder:text-t3 focus:border-primary-600 focus:outline-none"
              />
              <div>
                <Button size="s" variant="secondary" type="submit" disabled={!draft.trim()}>
                  Comment
                </Button>
              </div>
            </form>
          </Card>

          <div className="flex flex-col gap-2.5">
            <Button
              size="l"
              full
              icon={FileSignature}
              disabled={proceedings !== "approval"}
              onClick={() => {
                setSignOpen(true);
                setSignStep("choose");
              }}
            >
              Approve &amp; Sign
            </Button>
            <Button
              size="l"
              full
              variant="secondary"
              icon={Undo2}
              disabled={proceedings !== "approval"}
              onClick={() => setReturnOpen(true)}
            >
              Request changes
            </Button>
          </div>
        </aside>
      </div>

      {/* Return Modal */}
      <Modal
        open={returnOpen}
        onClose={() => setReturnOpen(false)}
        title="Request changes"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReturnOpen(false)}>
              Cancel
            </Button>
            <Button
              icon={Undo2}
              disabled={!returnNote.trim()}
              onClick={async () => {
                if (!(await run(() => api("POST", "/proceedings/step", { step: "return", note: returnNote.trim() }))))
                  return;
                setReturnOpen(false);
                setReturnNote("");
                toast("Returned to TL Section with your comments", "info");
              }}
            >
              Return to TL Section
            </Button>
          </>
        }
      >
        <Textarea
          label="What should be changed?"
          required
          value={returnNote}
          onChange={(e) => setReturnNote(e.target.value)}
          placeholder="e.g. Item 5 — make the deadline 05-12-2026 and add Rural Development as a joint department."
        />
      </Modal>

      {/* Sign Modal */}
      <Modal
        open={signOpen}
        onClose={() => setSignOpen(false)}
        title={signStep === "done" ? "Approved" : "Approve & sign proceedings"}
        size="s"
        footer={
          signStep === "choose" ? (
            <>
              <Button variant="secondary" onClick={() => setSignOpen(false)}>
                Cancel
              </Button>
              <Button icon={PenLine} disabled={!demo && !password} onClick={sign}>
                Approve
              </Button>
            </>
          ) : signStep === "done" ? (
            <Button
              icon={Send}
              onClick={() => {
                setSignOpen(false);
                setStage("signed");
              }}
            >
              Continue to issue
            </Button>
          ) : undefined
        }
      >
        {signStep === "choose" && (
          <div className="flex flex-col gap-3">
            <Alert tone="info" title="Approval in the portal">
              Your approval is recorded with the time and a fingerprint of the document. It is not an Aadhaar or DSC
              signature.
            </Alert>
            {!demo && (
              <Input
                label="Your password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </div>
        )}
        {signStep === "signing" && (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <Loader2 size={32} className="animate-spin text-primary-600" aria-hidden />
            <p className="text-sm text-t1">Recording the approval…</p>
          </div>
        )}
        {signStep === "done" && (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-st-completed-bg text-st-completed">
              <BadgeCheck size={34} aria-hidden />
            </span>
            <p className="text-base font-bold text-t1">{`Proceedings #${last.no} approved`}</p>
            <p className="text-sm text-t2">{`Approved by ${office.designation} · ${signedAt}`}</p>
            <p className="inline-flex items-center gap-1 text-xs text-t3">
              <CheckCircle2 size={12} aria-hidden /> Recorded in the audit log
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
