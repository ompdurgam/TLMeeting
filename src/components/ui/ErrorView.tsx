"use client";

import { useEffect } from "react";
import { RotateCcw } from "@/components/icons";
import Tap from "./Tap";
import s from "./status.module.css";

/** Shown when a screen cannot be loaded. The technical detail goes to the console only. */
export default function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className={s.page} role="alert">
      <span className={s.codeErr}>!</span>
      <h1 className="h1">Something went wrong</h1>
      <p className="body-l muted">This section could not be loaded. Your saved work is safe. Try again, and if it keeps happening, call the help desk and quote the reference below.</p>
      <span className={s.ref}>Ref: {error.digest ?? "TL-CLIENT-ERR"}</span>
      <div className="row g8 wrap" style={{ justifyContent: "center" }}>
        <Tap className={s.primary} onClick={reset}>
          <RotateCcw size={16} aria-hidden /> Try again
        </Tap>
        {/* A full page load, in case the app itself is what failed */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/login" className={s.secondary}>
          Go to sign-in
        </a>
      </div>
    </div>
  );
}
