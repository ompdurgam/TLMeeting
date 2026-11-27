"use client";

import { createContext, useCallback, useContext, useState } from "react";
import Grow from "@mui/material/Grow";
import MuiAlert from "@mui/material/Alert";
import s from "@/components/ui/Overlay.module.css";

type Tone = "success" | "info" | "warning" | "error";
type Toast = { id: number; tone: Tone; text: string };

const ToastCtx = createContext<(text: string, tone?: Tone) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = (id: number) => setToasts((t) => t.filter((x) => x.id !== id));
  const push = useCallback((text: string, tone: Tone = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, tone, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className={s.toasts} role="status" aria-live="polite">
        {toasts.map((t) => (
          <Grow in appear key={t.id}>
            <MuiAlert severity={t.tone} variant="filled" onClose={() => dismiss(t.id)} role="none" sx={{ boxShadow: "var(--e3)" }}>
              {t.text}
            </MuiAlert>
          </Grow>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
