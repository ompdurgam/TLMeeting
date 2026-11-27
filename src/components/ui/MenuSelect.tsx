"use client";

import { Children, isValidElement } from "react";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";

type OptionProps = { value?: string | number; children?: React.ReactNode };

/** Compact Material select. Takes <option> children so it can stand in for a native select. */
export default function MenuSelect({
  value,
  onChange,
  children,
  dense,
  full,
  ai,
  "aria-label": ariaLabel,
  "aria-invalid": invalid,
}: {
  value?: string | number;
  onChange?: (e: { target: { value: string } }) => void;
  children: React.ReactNode;
  dense?: boolean;
  full?: boolean;
  /** Value was suggested by AI and not yet verified */
  ai?: boolean;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
}) {
  const options = Children.toArray(children)
    .filter((c): c is React.ReactElement<OptionProps> => isValidElement(c))
    .map((c) => ({ value: String(c.props.value ?? c.props.children ?? ""), label: c.props.children }));
  const state = value !== undefined ? { value: String(value) } : { defaultValue: options[0]?.value ?? "" };
  return (
    <Select
      size="small"
      displayEmpty
      fullWidth={full}
      error={invalid}
      {...state}
      onChange={(e) => onChange?.({ target: { value: String(e.target.value) } })}
      slotProps={{ input: { "aria-label": ariaLabel } }}
      MenuProps={{ slotProps: { paper: { sx: { maxHeight: 360 } } } }}
      sx={{ fontSize: "0.875rem", height: dense ? 36 : 42, minWidth: dense ? 72 : 120, maxWidth: full ? "none" : 260, ...(ai ? { bgcolor: "var(--ai-bg)", color: "var(--ai-text)" } : {}) }}
    >
      {options.map((o) => (
        <MenuItem key={o.value} value={o.value}>
          {o.label}
        </MenuItem>
      ))}
    </Select>
  );
}
