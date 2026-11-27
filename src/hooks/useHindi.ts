"use client";

import { useEffect, useState } from "react";
import { loadGlossary, toHindi } from "@/i18n/translate";

/** Glossary Hindi whatever the display language, for documents shown in both languages. */
export function useHindi() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let on = true;
    loadGlossary().then(
      () => on && setReady(true),
      () => {},
    );
    return () => {
      on = false;
    };
  }, []);
  return (en: string) => (ready ? (toHindi(en) ?? en) : en);
}
