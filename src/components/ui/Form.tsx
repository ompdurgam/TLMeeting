"use client";

import { useId, useState } from "react";
import { Search } from "@/components/icons";

type Common = { label: string; required?: boolean; helper?: string; error?: string };

const fieldCls =
  "w-full rounded-lg border bg-surface px-3 py-2 text-sm text-t1 placeholder:text-t3 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-600 disabled:opacity-50 disabled:bg-sunken";

export function Input({
  label,
  required,
  helper,
  error,
  prefix,
  className = "",
  ...rest
}: Common & { prefix?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const autoId = useId();
  const id = rest.id ?? autoId;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-xs font-semibold text-t1">
        {label}
        {required && <span className="ml-0.5 text-st-overdue">*</span>}
      </label>
      <div className="relative flex items-center">
        {prefix && (
          <span className="pointer-events-none absolute left-3 text-sm text-t2 select-none">
            {prefix}
          </span>
        )}
        <input
          id={id}
          required={required}
          {...rest}
          className={`${fieldCls} ${prefix ? "pl-8" : ""} ${
            error ? "border-st-overdue focus:border-st-overdue focus:ring-st-overdue/25" : "border-bd-strong"
          }`}
        />
      </div>
      {(error ?? helper) && (
        <p className={`text-xs ${error ? "text-st-overdue" : "text-t2"}`}>{error ?? helper}</p>
      )}
    </div>
  );
}

export function Textarea({
  label,
  required,
  helper,
  error,
  maxLength,
  defaultValue,
  value,
  onChange,
  rows = 4,
  placeholder,
  disabled,
  className = "",
  ...html
}: Common & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const autoId = useId();
  const id = html.id ?? autoId;
  const [ownLen, setOwnLen] = useState(String(defaultValue ?? "").length);
  const len = value !== undefined ? String(value).length : ownLen;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-xs font-semibold text-t1">
        {label}
        {required && <span className="ml-0.5 text-st-overdue">*</span>}
      </label>
      <textarea
        id={id}
        rows={rows}
        required={required}
        maxLength={maxLength}
        placeholder={placeholder}
        disabled={disabled}
        {...(value !== undefined ? { value } : { defaultValue })}
        onChange={(e) => {
          setOwnLen(e.target.value.length);
          onChange?.(e);
        }}
        {...html}
        className={`${fieldCls} resize-y ${
          error ? "border-st-overdue focus:border-st-overdue focus:ring-st-overdue/25" : "border-bd-strong"
        }`}
      />
      {(error || helper || maxLength) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className={error ? "text-st-overdue" : "text-t2"}>{error ?? helper}</span>
          {maxLength && (
            <span className="text-t3 tabular-nums">
              {len} / {maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function Select({
  label,
  options,
  required,
  helper,
  value,
  defaultValue,
  onChange,
  disabled,
  className = "",
}: {
  label: string;
  options: string[];
  required?: boolean;
  helper?: string;
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  const state = value !== undefined ? { value } : { defaultValue: defaultValue ?? options[0] };
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-xs font-semibold text-t1">
        {label}
        {required && <span className="ml-0.5 text-st-overdue">*</span>}
      </label>
      <select
        id={id}
        required={required}
        disabled={disabled}
        {...state}
        onChange={onChange}
        className={`${fieldCls} border-bd-strong cursor-pointer`}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      {helper && <p className="text-xs text-t2">{helper}</p>}
    </div>
  );
}

export function SearchInput({
  placeholder,
  value,
  onChange,
  hint,
}: {
  placeholder: string;
  value?: string;
  onChange?: (v: string) => void;
  hint?: string;
}) {
  return (
    <div className="relative flex w-full items-center">
      <Search size={16} className="pointer-events-none absolute left-3 text-t3" aria-hidden />
      <input
        type="search"
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className="h-10 w-full rounded-lg border border-bd-strong bg-surface pl-9 pr-12 text-sm text-t1 placeholder:text-t3 transition-colors focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500/25"
      />
      {hint && (
        <kbd className="pointer-events-none absolute right-2.5 rounded border border-bd bg-sunken px-1.5 py-0.5 text-[11px] font-medium text-t2">
          {hint}
        </kbd>
      )}
    </div>
  );
}

export function Checkbox({
  label,
  defaultChecked,
  checked,
  onChange,
}: {
  label: React.ReactNode;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (v: boolean) => void;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-t1 select-none">
      <input
        type="checkbox"
        defaultChecked={defaultChecked}
        checked={checked}
        onChange={(e) => onChange?.(e.target.checked)}
        className="h-4 w-4 rounded border-bd-strong accent-primary-600 cursor-pointer"
      />
      <span>{label}</span>
    </label>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
  description,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 select-none">
      <span className="flex flex-col">
        <span className="text-sm font-medium text-t1">{label}</span>
        {description && <span className="text-xs text-t2">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary-600 ${
          checked ? "bg-primary-600" : "bg-bd-strong"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-surface shadow-xs transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </label>
  );
}
