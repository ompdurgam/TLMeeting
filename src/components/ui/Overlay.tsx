"use client";

import { useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, HelpCircle, X, XCircle } from "@/components/icons";

/* ---------- Side drawer ---------- */
export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = 480,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: number;
}) {
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-t1/35 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
        aria-hidden
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        style={{ width: `min(${width}px, 100vw)` }}
        className="relative z-10 flex h-full flex-col border-l border-bd bg-surface shadow-2xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-bd px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 className="text-lg font-semibold text-t1" id={id}>
              {title}
            </h2>
            {subtitle && <div className="text-sm text-t2">{subtitle}</div>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-t2 hover:bg-sunken hover:text-t1 cursor-pointer"
          >
            <X size={18} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</div>
        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-bd bg-subtle px-4 py-3 sm:px-6 sm:py-4">
            {footer}
          </footer>
        )}
      </aside>
    </div>,
    document.body,
  );
}

/* ---------- Modal (S/M/L) ---------- */
const modalMaxWidths = { s: "28rem", m: "36rem", l: "56rem" };
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = "m",
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "s" | "m" | "l";
}) {
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-50 bg-t1/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        style={{
          position: "fixed",
          inset: 0,
          margin: "auto",
          width: "calc(100% - 1.5rem)",
          maxWidth: modalMaxWidths[size],
          height: "fit-content",
          maxHeight: "90dvh",
        }}
        className="z-50 flex flex-col overflow-hidden rounded-2xl border border-bd bg-surface shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-bd px-4 py-3 sm:px-6 sm:py-4">
          <h2 className="min-w-0 truncate text-base sm:text-lg font-semibold text-t1" id={id}>
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-t2 hover:bg-sunken hover:text-t1 cursor-pointer"
          >
            <X size={18} />
          </button>
        </header>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">{children}</div>
        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-bd bg-subtle/60 px-4 py-3 sm:px-6 sm:py-4 rounded-b-2xl">
            {footer}
          </footer>
        )}
      </div>
    </>,
    document.body,
  );
}

/* ---------- Tabs ---------- */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  variant = "line",
}: {
  tabs: { id: T; label: React.ReactNode; count?: number; disabled?: boolean; why?: string }[];
  value: T;
  onChange: (id: T) => void;
  variant?: "line" | "segmented";
}) {
  if (variant === "segmented") {
    return (
      <div
        role="tablist"
        className="inline-flex w-full sm:w-auto max-w-full flex-wrap items-center gap-1 rounded-lg bg-sunken p-1 border border-bd/60"
      >
        {tabs.map((t) => {
          const active = t.id === value;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={t.disabled}
              title={t.disabled ? t.why : undefined}
              onClick={() => onChange(t.id)}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                active
                  ? "bg-surface text-primary-600 shadow-xs font-semibold"
                  : "text-t2 hover:text-t1"
              }`}
            >
              <span>{t.label}</span>
              {t.count !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums leading-none ${
                    active ? "bg-primary-50 text-primary-700" : "bg-bd/70 text-t2"
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div role="tablist" className="flex flex-wrap items-center gap-1 border-b border-bd">
      {tabs.map((t) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={t.disabled}
            title={t.disabled ? t.why : undefined}
            onClick={() => onChange(t.id)}
            className={`relative inline-flex items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              active
                ? "border-primary-600 text-primary-600 font-semibold"
                : "border-transparent text-t2 hover:text-t1 hover:border-bd-strong"
            }`}
          >
            <span>{t.label}</span>
            {t.count !== undefined && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs tabular-nums leading-none ${
                  active ? "bg-primary-50 text-primary-700" : "bg-sunken text-t2"
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Inline alert banner ---------- */
const alertStyles = {
  info: {
    wrap: "border-st-progress/30 bg-st-progress-bg/60 text-t1",
    icon: "text-st-progress",
    Icon: HelpCircle,
  },
  success: {
    wrap: "border-st-completed/30 bg-st-completed-bg/70 text-t1",
    icon: "text-st-completed",
    Icon: CheckCircle2,
  },
  warning: {
    wrap: "border-st-due/30 bg-st-due-bg/70 text-t1",
    icon: "text-st-due",
    Icon: AlertTriangle,
  },
  error: {
    wrap: "border-st-overdue/30 bg-st-overdue-bg/70 text-t1",
    icon: "text-st-overdue",
    Icon: XCircle,
  },
};

export function Alert({
  tone = "info",
  title,
  children,
  action,
}: {
  tone?: "info" | "success" | "warning" | "error";
  title: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  const { wrap, icon, Icon } = alertStyles[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${wrap}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Icon size={18} className={`mt-0.5 shrink-0 ${icon}`} aria-hidden />
        <div className="flex flex-col gap-0.5 text-sm">
          <div className="font-semibold text-t1">{title}</div>
          {children && <div className="text-t2">{children}</div>}
        </div>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}
