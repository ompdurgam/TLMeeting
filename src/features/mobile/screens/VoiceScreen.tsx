"use client";

import { useRecorder } from "@/hooks/useRecorder";
import { api, ApiError, errorMessage } from "@/lib/apiClient";
import { usePortal } from "@/providers/PortalProvider";
import type { DepartmentItem } from "@/types/portal";
import MuiButton from "@mui/material/Button";
import Tap from "@/components/ui/Tap";
import { useEffect, useState } from "react";
import { Mic, Send, Sparkles, Square } from "@/components/icons";
import { useToast } from "@/providers/ToastProvider";
import s from "@/features/mobile/mobile.module.css";
import { TopBar } from "@/features/mobile/shared";

export default function VoiceScreen({ item, back, onSave }: { item: DepartmentItem; back: () => void; onSave: (remark: string) => Promise<boolean> }) {
  const toast = useToast();
  const { ai: service, demo } = usePortal();
  const ai = service?.voice ?? false;
  const recorder = useRecorder();
  const [phase, setPhase] = useState<"idle" | "rec" | "processing" | "review">("idle");
  const [sec, setSec] = useState(0);
  const [text, setText] = useState("");

  useEffect(() => {
    if (phase !== "rec") return;
    const t = setInterval(() => setSec((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);
  useEffect(() => {
    if (ai || phase !== "processing") return;
    const t = setTimeout(() => {
      setText(
        "Counter affidavit draft is ready and was sent to the Advocate General's office on 19-11. We expect vetting by 22-11 and will file before the hearing on 23-11. No extension needed.",
      );
      setPhase("review");
    }, 1400);
    return () => clearTimeout(t);
  }, [ai, phase]);

  // Without an AI service that reads audio the recording is simulated
  const begin = async () => {
    if (!ai && !demo) return toast("Voice notes need an AI service. Write the update instead.", "error");
    try {
      if (ai) await recorder.start();
      setSec(0);
      setPhase("rec");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Recording failed", "error");
    }
  };
  const finish = async () => {
    setPhase("processing");
    if (!ai) return;
    try {
      const clip = await recorder.stop();
      setText((await api<{ text: string }>("POST", "/voice/transcribe", clip)).text);
      setPhase("review");
    } catch (e) {
      setPhase("idle");
      toast(e instanceof ApiError || !(e instanceof Error) ? errorMessage(e) : e.message, "error");
    }
  };

  return (
    <>
      <TopBar title="Voice update" back={back} />
      <div className={s.body}>
        <span className="caption muted">{item.id}</span>
        <span className={s.itemTitle}>{item.title}</span>
        {phase !== "review" ? (
          <div className={s.voice}>
            <div className={`${s.wave} ${phase === "rec" ? s.waveOn : ""}`} aria-hidden>
              {Array.from({ length: 24 }, (_, i) => (
                <i key={i} style={{ animationDelay: `${(i % 6) * 0.11}s` }} />
              ))}
            </div>
            <span className={s.timer}>
              {String(Math.floor(sec / 60)).padStart(2, "0")}:{String(sec % 60).padStart(2, "0")}
            </span>
            <span className="body-m muted" aria-live="polite">
              {phase === "idle" ? "Tap to start. Speak in English or Hindi." : phase === "rec" ? "Recording… tap to stop." : "Transcribing with AI…"}
            </span>
            <Tap
              className={phase === "rec" ? s.bigMicOn : s.bigMic}
              disabled={phase === "processing"}
              aria-label={phase === "rec" ? "Stop recording" : "Start recording"}
              onClick={() => (phase === "idle" ? begin() : phase === "rec" && finish())}
            >
              {phase === "rec" ? <Square size={32} /> : <Mic size={36} />}
            </Tap>
          </div>
        ) : (
          <>
            <div className={s.aiBox}>
              <span className="row g4 caption c-ai strong">
                <Sparkles size={14} aria-hidden /> {ai ? "AI transcript · check before sending" : "AI transcript · High confidence"}
              </span>
              <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} aria-label="Transcript" />
              <span className="caption muted">{ai ? "The recording is not kept. Only this text is sent." : `Audio (${sec || 18}s) is attached to the update.`}</span>
            </div>
            <MuiButton variant="text" className={s.link}
              onClick={() => {
                setPhase("idle");
                setSec(0);
              }}
            >
              Record again
            </MuiButton>
          </>
        )}
      </div>
      {phase === "review" && (
        <div className={s.sticky}>
          <MuiButton variant="contained" className={s.primary}
            disabled={!text.trim()}
            onClick={async () => {
              if (!(await onSave(text.trim()))) return;
              toast("Voice update submitted");
              back();
            }}
          >
            <Send size={18} aria-hidden /> Submit update
          </MuiButton>
        </div>
      )}
    </>
  );
}
