"use client";

import ButtonBase, { type ButtonBaseProps } from "@mui/material/ButtonBase";

/** A custom-shaped button (cards, rows, tiles) with Material ripple. Layout comes from the caller's class. */
export default function Tap({ sx, ...props }: ButtonBaseProps) {
  return <ButtonBase {...props} sx={{ display: "inline-block", alignItems: "normal", justifyContent: "normal", font: "inherit", ...sx }} />;
}
