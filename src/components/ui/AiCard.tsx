"use client";

import Tap from "./Tap";
import { useState } from "react";
import { Check, Pencil, RotateCcw, Sparkles, X } from "@/components/icons";
import Button from "./Button";
import { AiBadge, ConfidenceMeter } from "./Chips";
import type { Confidence } from "@/types/domain";
import s from "./AiCard.module.css";

/**
 * AI suggestion (spec B6): violet surface, ✦ AI badge, confidence, Accept · Edit · Reject.
 * After a human decision it shows "✓ Verified by …" (or a rejected note) with Undo.
 */
export default function AiCard({
  kind,
  title,
  children,
  confidence,
  pct,
  reviewer = "Officer 08",
  meta,
  initial = "pending",
  onDecision,
  editable = true,
  dismissLabel,
}: {
  kind?: string;
  title?: React.ReactNode;
  children: React.ReactNode;
  confidence: Confidence;
  pct?: number;
  reviewer?: string;
  meta?: React.ReactNode;
  initial?: "pending" | "accepted" | "rejected";
  onDecision?: (d: "accepted" | "rejected") => void;
  editable?: boolean;
  /** Use Dismiss / Mark reviewed wording instead of Accept / Reject (e.g. insights) */
  dismissLabel?: boolean;
}) {
  const [state, setState] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [time, setTime] = useState("");

  const decide = (d: "accepted" | "rejected") => {
    setState(d);
    setEditing(false);
    setTime(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase());
    onDecision?.(d);
  };

  if (state === "rejected")
    return (
      <div className={`${s.card} ${s.rejected}`}>
        <X size={16} aria-hidden />
        <span className="body-m grow">
          {dismissLabel ? "Dismissed" : "Rejected"}: {typeof title === "string" ? title : kind}
        </span>
        <Tap className={s.undo} onClick={() => setState("pending")}>
          <RotateCcw size={14} aria-hidden /> Undo
        </Tap>
      </div>
    );

  const verified = state === "accepted";
  return (
    <article className={`${s.card} ${verified ? s.verified : ""}`}>
      <div className="row between g8 wrap">
        <div className="row g8 wrap">
          {verified ? <AiBadge verifiedBy={time ? `${reviewer}, ${time}` : reviewer} /> : <AiBadge />}
          {kind && <span className={s.kind}>{kind}</span>}
        </div>
        {!verified && <ConfidenceMeter level={confidence} pct={pct} />}
      </div>
      {title && <p className="body-l strong">{title}</p>}
      {editing ? (
        <div className={s.edit} contentEditable suppressContentEditableWarning role="textbox" aria-label="Edit AI suggestion">
          {children}
        </div>
      ) : (
        <div className="body-m">{children}</div>
      )}
      {meta && <div className="row g8 wrap">{meta}</div>}
      {!verified && (
        <div className="row g8 wrap">
          {editing ? (
            <>
              <Button size="s" icon={Check} onClick={() => decide("accepted")}>
                Save &amp; accept
              </Button>
              <Button size="s" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <>
              <Button size="s" icon={Check} onClick={() => decide("accepted")}>
                {dismissLabel ? "Mark reviewed" : "Accept"}
              </Button>
              {editable && (
                <Button size="s" variant="secondary" icon={Pencil} onClick={() => setEditing(true)}>
                  Edit
                </Button>
              )}
              <Button size="s" variant="ghost" icon={X} onClick={() => decide("rejected")}>
                {dismissLabel ? "Dismiss" : "Reject"}
              </Button>
            </>
          )}
        </div>
      )}
      {verified && (
        <Tap className={s.undo} onClick={() => setState("pending")}>
          <RotateCcw size={14} aria-hidden /> Undo
        </Tap>
      )}
    </article>
  );
}

/** Static AI-generated block (no decision needed, e.g. summaries) */
export function AiBlock({ children, title, verifiedBy }: { children: React.ReactNode; title?: string; verifiedBy?: string }) {
  return (
    <div className={s.card}>
      <div className="row g8">
        <Sparkles size={16} className="c-ai" aria-hidden />
        {title && <span className="label">{title}</span>}
        <AiBadge verifiedBy={verifiedBy} compact />
      </div>
      <div className="body-m">{children}</div>
    </div>
  );
}
