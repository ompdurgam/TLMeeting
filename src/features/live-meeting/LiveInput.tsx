"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Send, Square } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Select, Textarea } from "@/components/ui/Form";
import { useRecorder } from "@/hooks/useRecorder";
import { api, errorMessage } from "@/lib/apiClient";
import { useChange, usePortal } from "@/providers/PortalProvider";
import { useToast } from "@/providers/ToastProvider";

const CLIP_MS = 15_000;

type SpeechRec = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

/** Captures live audio -> STT (/live/clips or Web Speech fallback) -> transcript -> LLM agenda tagging. */
export default function LiveInput({
  elapsed,
  paused,
  autoStart,
  onMic,
}: {
  elapsed: string;
  paused: boolean;
  autoStart?: boolean;
  onMic: (on: boolean) => void;
}) {
  const { ai, office, departments } = usePortal();
  const run = useChange();
  const toast = useToast();
  const recorder = useRecorder();
  const people = [
    { id: "", label: "Unknown speaker" },
    { id: "chair", label: office.designation },
    ...departments.map((d) => ({ id: d.id, label: d.name })),
  ];
  const [speaker, setSpeaker] = useState("");
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [level, setLevel] = useState(0);
  const [on, setOn] = useState(false);
  const autoTried = useRef(false);
  const now = useRef({ elapsed, speaker });
  now.current = { elapsed, speaker };

  useEffect(() => onMic(on), [on, onMic]);

  // Auto-start voice capture when entering right after "Start meeting"
  useEffect(() => {
    if (!autoStart || autoTried.current || paused) return;
    autoTried.current = true;
    setOn(true);
  }, [autoStart, paused]);

  // Live microphone audio-level meter so user sees immediate visual confirmation of recording
  useEffect(() => {
    if (!on || paused || typeof navigator === "undefined" || !navigator.mediaDevices) {
      setLevel(0);
      return;
    }
    let cancelled = false;
    let raf = 0;
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;

    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        ctx = new AudioCtx();
        const src = ctx.createMediaStreamSource(s);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (cancelled) return;
          analyser.getByteFrequencyData(data);
          const avg = data.reduce((sum, v) => sum + v, 0) / (data.length || 1);
          setLevel(Math.min(100, Math.round((avg / 90) * 100)));
          raf = requestAnimationFrame(tick);
        };
        tick();
      })
      .catch(() => {
        if (!cancelled) setLevel(0);
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
      setLevel(0);
    };
  }, [on, paused]);

  // Voice capture -> STT pipeline (server Whisper/Gemini STT when ai.voice is on, or browser Web Speech API fallback)
  useEffect(() => {
    if (!on || paused) {
      setInterim("");
      return;
    }
    let stopped = false;

    if (ai?.voice) {
      let timer: ReturnType<typeof setTimeout>;
      const send = async (at: string, who: string) => {
        const clip = await recorder.stop();
        await run(() => api("POST", "/live/clips", { ...clip, at, speaker: who }));
      };
      const fail = (e: unknown) => {
        if (stopped) return;
        setOn(false);
        toast(e instanceof Error ? e.message : errorMessage(e), "error");
      };
      const next = async () => {
        const { elapsed: at, speaker: who } = now.current;
        await recorder.start();
        if (stopped) return;
        timer = setTimeout(async () => {
          try {
            await send(at, who);
            if (!stopped) await next();
          } catch (e) {
            fail(e);
          }
        }, CLIP_MS);
      };
      next().catch(fail);
      return () => {
        stopped = true;
        clearTimeout(timer);
        const { elapsed: at, speaker: who } = now.current;
        send(at, who).catch(() => {});
      };
    }

    // Browser Web Speech API fallback for live STT
    const win = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      setOn(false);
      toast("Browser voice STT is unavailable here. Type the line or enable AI voice in Admin.", "warning");
      return;
    }
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-IN";
    rec.onresult = (e) => {
      const lastIdx = e.results.length - 1;
      const item = e.results[lastIdx];
      const transcript = item?.[0]?.transcript?.trim() ?? "";
      if (!transcript) return;
      if (!item.isFinal) {
        setInterim(transcript);
        return;
      }
      setInterim("");
      const { elapsed: at, speaker: who } = now.current;
      void run(() => api("POST", "/live/lines", { at, speaker: who, text: transcript.slice(0, 2000) }));
    };
    rec.onerror = (e) => {
      if (stopped || e.error === "aborted" || e.error === "no-speech") return;
      setOn(false);
      setInterim("");
      toast(`Microphone STT stopped (${e.error})`, "error");
    };
    rec.onend = () => {
      if (stopped) return;
      try {
        rec.start();
      } catch {
        setOn(false);
      }
    };
    try {
      rec.start();
    } catch {
      setOn(false);
    }
    return () => {
      stopped = true;
      setInterim("");
      try {
        rec.stop();
      } catch {
        /* already stopped */
      }
    };
  }, [on, paused, ai?.voice]); // eslint-disable-line react-hooks/exhaustive-deps

  const add = async () => {
    if (await run(() => api("POST", "/live/lines", { at: elapsed, speaker, text: text.trim() }))) setText("");
  };

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        add();
      }}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[200px_1fr]">
        <Select
          label="Speaker"
          options={people.map((x) => x.label)}
          value={people.find((x) => x.id === speaker)?.label ?? ""}
          onChange={(e) => setSpeaker(people.find((x) => x.label === e.target.value)?.id ?? "")}
        />
        <Textarea
          label="What was said"
          rows={2}
          maxLength={2000}
          value={text}
          disabled={paused}
          onChange={(e) => setText(e.target.value)}
          placeholder={on ? "Listening via microphone STT…" : "Type spoken line or click Start Voice Capture"}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="s" icon={Send} disabled={paused || !text.trim()}>
          Add line
        </Button>
        <Button
          size="s"
          variant={on ? "danger" : "secondary"}
          icon={on ? Square : Mic}
          disabled={paused}
          onClick={() => setOn(!on)}
        >
          {on ? "Stop voice capture" : "Start voice capture"}
        </Button>
        {on && !paused && (
          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-2 rounded-full border border-recording/30 bg-recording/5 px-2.5 py-1 text-xs font-medium text-t1"
          >
            <span className="h-2 w-2 rounded-full bg-recording animate-pulse" aria-hidden />
            <span>{ai?.voice ? "REC · AI Voice STT" : "REC · Browser STT"}</span>
            <span className="inline-flex items-end gap-0.5 h-3" aria-label={`Microphone level ${level}%`}>
              {[15, 32, 50, 70, 88].map((threshold, idx) => (
                <span
                  key={threshold}
                  className={`w-0.5 rounded-full transition-all duration-100 ${
                    level >= threshold ? "bg-recording" : "bg-bd"
                  }`}
                  style={{ height: `${6 + idx * 1.5}px` }}
                />
              ))}
            </span>
          </span>
        )}
        {on && paused && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-bd bg-subtle px-2.5 py-1 text-xs font-medium text-t3">
            ❚❚ Recording paused
          </span>
        )}
      </div>
      {interim && on && !paused && (
        <p className="rounded-lg border border-bd bg-subtle/60 px-3 py-1.5 text-xs text-t2 italic">
          Hearing: &ldquo;{interim}&rdquo;
        </p>
      )}
    </form>
  );
}
