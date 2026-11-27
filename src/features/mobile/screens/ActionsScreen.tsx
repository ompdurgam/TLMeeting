"use client";

import type { DepartmentItem } from "@/types/portal";
import MuiIconButton from "@mui/material/IconButton";
import MuiButton from "@mui/material/Button";
import Tap from "@/components/ui/Tap";
import { useRef, useState } from "react";
import { CalendarPlus, Check, CheckCircle2, RefreshCw } from "@/components/icons";
import s from "@/features/mobile/mobile.module.css";
import { ItemCard, TopBar, type Go } from "@/features/mobile/shared";

export default function ActionsScreen({ items, go }: { items: DepartmentItem[]; go: Go }) {
  const [filter, setFilter] = useState<"all" | "overdue" | "due">("overdue");
  const [refreshing, setRefreshing] = useState(false);
  const rows = items.filter((x) =>
    filter === "overdue" ? x.daysLeft < 0 && x.status !== "Completed" : filter === "due" ? x.daysLeft >= 0 && x.daysLeft <= 7 : true,
  );
  return (
    <>
      <TopBar
        title="Action points"
        action={
          <MuiIconButton color="inherit"
            aria-label="Refresh"
            onClick={() => {
              setRefreshing(true);
              setTimeout(() => setRefreshing(false), 700);
            }}
          >
            <RefreshCw size={20} className={refreshing ? s.spin : ""} />
          </MuiIconButton>
        }
      />
      <div className={s.body}>
        <div className={s.seg} role="tablist">
          {(
            [
              ["overdue", "Overdue"],
              ["due", "Due Soon"],
              ["all", "All"],
            ] as const
          ).map(([id, l]) => (
            <Tap key={id} role="tab" aria-selected={filter === id} className={filter === id ? s.segOn : ""} onClick={() => setFilter(id)}>
              {l}
            </Tap>
          ))}
        </div>
        <p className="caption muted">Use the buttons, or swipe left, to update or extend.</p>
        <div className="stack g8">
          {rows.map((it) => (
            <Swipeable key={it.id} onUpdate={() => go("update", it.id)} onExtend={() => go("extension", it.id)}>
              <ItemCard it={it} onClick={() => go("detail", it.id)} />
              <div className={s.cardActions}>
                <MuiButton size="small" onClick={() => go("update", it.id)}>
                  Update
                </MuiButton>
                <MuiButton size="small" onClick={() => go("extension", it.id)}>
                  Extend
                </MuiButton>
              </div>
            </Swipeable>
          ))}
          {rows.length === 0 && (
            <div className={s.empty}>
              <CheckCircle2 size={36} aria-hidden />
              <span>Nothing here.</span>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function Swipeable({ children, onUpdate, onExtend }: { children: React.ReactNode; onUpdate: () => void; onExtend: () => void }) {
  const [x, setX] = useState(0);
  const start = useRef<number | null>(null);
  const base = useRef(0);
  const moved = useRef(false);
  const OPEN = -152;
  return (
    <div className={s.swipe}>
      <div className={s.swipeActions} aria-hidden={x === 0}>
        <Tap className={s.swUpdate} onClick={onUpdate} tabIndex={x === 0 ? -1 : 0}>
          <Check size={18} aria-hidden /> Update
        </Tap>
        <Tap className={s.swExtend} onClick={onExtend} tabIndex={x === 0 ? -1 : 0}>
          <CalendarPlus size={18} aria-hidden /> Extend
        </Tap>
      </div>
      <div
        className={s.swipeFront}
        style={{ transform: `translateX(${x}px)`, transition: start.current === null ? "transform 180ms ease" : "none" }}
        onPointerDown={(e) => {
          start.current = e.clientX;
          base.current = x;
          moved.current = false;
        }}
        onPointerMove={(e) => {
          if (start.current === null) return;
          const dx = e.clientX - start.current;
          if (Math.abs(dx) > 6) moved.current = true;
          setX(Math.max(OPEN - 20, Math.min(0, base.current + dx)));
        }}
        onPointerUp={() => {
          start.current = null;
          setX((v) => (v < OPEN / 2 ? OPEN : 0));
        }}
        onPointerLeave={() => {
          if (start.current === null) return;
          start.current = null;
          setX((v) => (v < OPEN / 2 ? OPEN : 0));
        }}
        onClickCapture={(e) => {
          if (moved.current || x !== 0) {
            e.stopPropagation();
            e.preventDefault();
            if (!moved.current) setX(0);
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
