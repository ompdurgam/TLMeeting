"use client";

import { useCallback, useEffect, useRef } from "react";

const MAX_SECONDS = 120;
const TYPES = ["audio/webm", "audio/ogg", "audio/mp4"];

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error("The recording could not be read."));
    reader.readAsDataURL(blob);
  });

/** Records from the microphone, up to two minutes. The microphone is released when recording stops or the screen closes. */
export function useRecorder() {
  const recorder = useRef<MediaRecorder | null>(null);
  const release = useCallback(() => {
    recorder.current?.stream.getTracks().forEach((t) => t.stop());
    recorder.current = null;
  }, []);
  useEffect(() => release, [release]);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices || typeof MediaRecorder === "undefined") throw new Error("This browser cannot record. Type the update instead.");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      throw new Error("The microphone is blocked. Allow it in the browser, or type the update.");
    }
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    recorder.current = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    recorder.current.start();
    const mine = recorder.current;
    setTimeout(() => mine.state === "recording" && mine.stop(), MAX_SECONDS * 1000);
  }, []);

  const stop = useCallback(async () => {
    const r = recorder.current;
    if (!r) throw new Error("Nothing was recorded.");
    recorder.current = null; // another clip may start while this one is being read
    const chunks: Blob[] = [];
    const done = new Promise<void>((resolve) => {
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => resolve();
    });
    if (r.state === "recording") {
      r.stop();
      await done;
    }
    const blob = new Blob(chunks);
    const type = (r.mimeType || "audio/webm").split(";")[0];
    r.stream.getTracks().forEach((t) => t.stop());
    return { mimeType: type === "audio/mp4" ? "audio/m4a" : type, data: await toBase64(blob) };
  }, []);

  return { start, stop, release };
}
