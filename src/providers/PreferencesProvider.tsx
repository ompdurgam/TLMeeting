"use client";

import { DEFAULT_LANG, type Lang } from "@/config/language";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Scale = 0.9 | 1 | 1.15;

type Prefs = {
  theme: "light" | "dark";
  contrast: "normal" | "high";
  scale: Scale;
  lang: Lang;
  sidebarCollapsed: boolean;
};

const defaults: Prefs = { theme: "light", contrast: "normal", scale: 1, lang: DEFAULT_LANG, sidebarCollapsed: false };

type Ctx = Prefs & { ready: boolean; set: (p: Partial<Prefs>) => void };
const PrefsContext = createContext<Ctx>({ ...defaults, ready: false, set: () => {} });

const KEY = "tl-prefs";

function read(): Prefs {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    // Preferences saved before Hindi was available did not choose a language
    if (saved.v !== 2) delete saved.lang;
    return { ...defaults, ...saved };
  } catch {
    return defaults;
  }
}

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(defaults);

  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPrefs(read());
    setReady(true);
    // Keep other open tabs in step
    const onStorage = (e: StorageEvent) => e.key === KEY && setPrefs(read());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const d = document.documentElement;
    d.dataset.theme = prefs.theme;
    d.dataset.contrast = prefs.contrast;
    d.style.setProperty("--scale", String(prefs.scale));
    d.lang = prefs.lang;
  }, [prefs, ready]);

  const set = useCallback((p: Partial<Prefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...p };
      try {
        localStorage.setItem(KEY, JSON.stringify({ ...next, v: 2 }));
      } catch {
        /* storage unavailable — preference lasts for this session only */
      }
      return next;
    });
  }, []);

  return <PrefsContext.Provider value={{ ...prefs, ready, set }}>{children}</PrefsContext.Provider>;
}

export const usePrefs = () => useContext(PrefsContext);
