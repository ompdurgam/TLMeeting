"use client";

import type { DepartmentItem } from "@/types/portal";
import MuiIconButton from "@mui/material/IconButton";
import Tap from "@/components/ui/Tap";
import { ArrowLeft, ChevronRight, Languages } from "@/components/icons";
import { Emblem } from "@/components/layout/Shell";
import { usePrefs } from "@/providers/PreferencesProvider";
import { StatusChip } from "@/components/ui/Chips";
import s from "@/features/mobile/mobile.module.css";

export type Screen = "wa" | "login" | "home" | "agenda" | "actions" | "detail" | "update" | "voice" | "alerts" | "extension" | "profile";
export type Go = (s: Screen, id?: string) => void;

export const daysText = (d: number) => (d < 0 ? `${-d} ${d === -1 ? "day" : "days"} overdue` : d === 0 ? "Due today" : `${d} ${d === 1 ? "day" : "days"} left`);
export const daysTone = (d: number) => (d < 0 ? s.overdue : d <= 3 ? s.due : s.ok);

export function TopBar({ title, back, action }: { title: string; back?: () => void; action?: React.ReactNode }) {
  return (
    <header className={s.top}>
      {back ? (
        <MuiIconButton color="inherit" onClick={back} aria-label="Back">
          <ArrowLeft size={22} />
        </MuiIconButton>
      ) : (
        <Emblem size={28} />
      )}
      <h1 className={s.topTitle}>{title}</h1>
      {action ?? <span style={{ width: 40 }} />}
    </header>
  );
}

export function ItemCard({ it, onClick }: { it: DepartmentItem; onClick: () => void }) {
  return (
    <Tap className={s.item} onClick={onClick}>
      <span className="row between g8">
        <span className="caption mono muted">
          {it.id} · Item {it.agendaNo}
        </span>
        <span className={`${s.days} ${daysTone(it.daysLeft)}`}>{daysText(it.daysLeft)}</span>
      </span>
      <span className={s.itemTitle}>{it.title}</span>
      <span className="row between g8">
        <StatusChip status={it.status} size="s" />
        <ChevronRight size={18} className="faint" aria-hidden />
      </span>
    </Tap>
  );
}

export function LangPicker() {
  const prefs = usePrefs();
  const cur = prefs.lang;
  return (
    <div className={s.langPick} role="radiogroup" aria-label="Language">
      <Languages size={16} aria-hidden />
      {(
        [
          ["en", "English"],
          ["hi", "हिन्दी"],
        ] as const
      ).map(([id, label]) => (
        <Tap
          key={id}
          role="radio"
          aria-checked={cur === id}
          className={cur === id ? s.langOn : ""}
          onClick={() => {
            prefs.set({ lang: id });
          }}
        >
          {label}
        </Tap>
      ))}
    </div>
  );
}
