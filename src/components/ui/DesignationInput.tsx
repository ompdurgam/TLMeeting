"use client";

import { useId } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/Form";
import { api } from "@/lib/apiClient";
import type { Designation } from "@/types/portal";

/** The designation list rarely changes: read once per session. */
export function useDesignations() {
  return useQuery({
    queryKey: ["designations"],
    queryFn: () => api<Designation[]>("GET", "/designations"),
    staleTime: Infinity,
    retry: false,
  });
}

/**
 * A designation field that suggests from master_designations while typing (English or Hindi).
 * Anything else can still be typed: the list helps, it does not restrict.
 */
export default function DesignationInput({
  label = "Designation",
  value,
  onChange,
  required,
  placeholder = "Start typing, e.g. Director, Collector, CMHO",
  helper,
  maxLength = 120,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  helper?: string;
  maxLength?: number;
}) {
  const listId = useId();
  const { data = [] } = useDesignations();
  return (
    <>
      <Input
        label={label}
        required={required}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        helper={helper}
        list={listId}
        autoComplete="off"
      />
      <datalist id={listId}>
        {data.map((d) => (
          // The label shows the Hindi name and the cadre beside each suggestion, and typing Hindi finds it too
          <option key={d.name} value={d.name} label={`${d.nameHi ? `${d.nameHi} · ` : ""}${d.cadre}`} />
        ))}
      </datalist>
    </>
  );
}
