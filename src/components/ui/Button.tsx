"use client";

import AppLink from "./AppLink";
import type { AppIcon } from "@/components/icons";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "ai" | "accent";
export type ButtonSize = "s" | "m" | "l";

type Props = {
  children?: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: AppIcon;
  iconRight?: AppIcon;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  type?: "button" | "submit";
  full?: boolean;
  className?: string;
  "aria-label"?: string;
};

const sizeCls: Record<ButtonSize, string> = {
  s: "h-8 px-3 text-xs gap-1.5 rounded-lg",
  m: "h-10 px-4 text-sm gap-2 rounded-lg",
  l: "h-11 px-5 text-sm gap-2 rounded-xl",
};

const iconOnlySizeCls: Record<ButtonSize, string> = {
  s: "h-8 w-8 rounded-lg",
  m: "h-10 w-10 rounded-lg",
  l: "h-11 w-11 rounded-xl",
};

const variantCls: Record<ButtonVariant, string> = {
  primary:
    "bg-primary-600 text-on-primary hover:bg-primary-700 shadow-xs border border-transparent",
  secondary:
    "bg-surface text-t1 border border-bd-strong hover:bg-subtle hover:border-primary-500/40 shadow-2xs",
  ghost:
    "bg-transparent text-primary-600 hover:bg-primary-50 border border-transparent",
  danger:
    "bg-st-overdue text-on-primary hover:opacity-90 shadow-xs border border-transparent",
  accent:
    "bg-accent-500 text-on-primary hover:opacity-90 shadow-xs border border-transparent",
  ai:
    "bg-ai-bg text-ai-text border border-ai-border hover:bg-ai-border/40 shadow-2xs",
};

export default function Button({
  children,
  variant = "primary",
  size = "m",
  icon: Icon,
  iconRight: IconRight,
  href,
  onClick,
  disabled,
  loading,
  type = "button",
  full,
  className = "",
  ...rest
}: Props) {
  const iconSize = size === "s" ? 15 : 17;
  const iconOnly = !children;
  const base =
    "inline-flex items-center justify-center font-medium transition-all duration-150 select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-primary-600 focus-visible:outline-offset-2 disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap";
  const cls = `${base} ${iconOnly ? iconOnlySizeCls[size] : sizeCls[size]} ${variantCls[variant]} ${full ? "w-full" : ""} ${className}`;

  const content = (
    <>
      {loading && (
        <span
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden
        />
      )}
      {!loading && Icon && <Icon size={iconOnly ? iconSize + 2 : iconSize} aria-hidden />}
      {children}
      {IconRight && <IconRight size={iconSize} aria-hidden />}
    </>
  );

  if (href && !disabled) {
    return (
      <AppLink href={href} className={cls} aria-label={rest["aria-label"]}>
        {content}
      </AppLink>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      aria-label={rest["aria-label"]}
      className={cls}
    >
      {content}
    </button>
  );
}

export function IconButton({
  icon: Icon,
  label,
  onClick,
  href,
  size = 40,
  badge,
  active,
}: {
  icon: AppIcon;
  label: string;
  onClick?: () => void;
  href?: string;
  size?: 32 | 40;
  badge?: number;
  active?: boolean;
}) {
  const dim = size === 32 ? "h-8 w-8" : "h-10 w-10";
  const cls = `relative inline-flex items-center justify-center rounded-lg transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-primary-600 ${dim} ${
    active
      ? "bg-primary-50 text-primary-600"
      : "text-t2 hover:bg-sunken hover:text-t1"
  }`;

  const inner = (
    <>
      <Icon size={size === 32 ? 16 : 20} aria-hidden />
      {badge !== undefined && badge > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-st-overdue px-1 text-[10px] font-bold text-on-primary leading-none">
          {badge > 9 ? "9+" : badge}
        </span>
      )}
    </>
  );

  if (href) {
    return (
      <AppLink href={href} aria-label={label} title={label} className={cls}>
        {inner}
      </AppLink>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cls}
    >
      {inner}
    </button>
  );
}
