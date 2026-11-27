"use client";

import { createTheme } from "@mui/material/styles";
import { colors } from "./colors";

const palette = (c: typeof colors.light) => ({
  primary: { main: c.primary600, dark: c.primary700, light: c.primary500, contrastText: c.onPrimary },
  secondary: { main: c.accentFill, contrastText: colors.fixed.onHeroAccent },
  success: { main: c.stCompleted },
  warning: { main: c.stDue },
  error: { main: c.stOverdue },
  info: { main: c.stProgress },
  background: { default: c.bgCanvas, paper: c.bgSurface },
  text: { primary: c.text1, secondary: c.text2 },
  divider: c.border,
});

/** Material theme: shape, type and component styles. All colour values come from ./colors. */
const theme = createTheme({
  cssVariables: { colorSchemeSelector: "data-theme" },
  colorSchemes: { light: { palette: palette(colors.light) }, dark: { palette: palette(colors.dark) } },
  shape: { borderRadius: 6 },
  typography: {
    fontFamily: "var(--font)",
    button: { textTransform: "none", fontWeight: 600, letterSpacing: 0 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 6, whiteSpace: "nowrap", "@media (max-width: 480px)": { whiteSpace: "normal", lineHeight: 1.25 } },
        sizeSmall: { minHeight: 32, padding: "4px 14px" },
        sizeMedium: { minHeight: 40, padding: "6px 16px" },
        sizeLarge: { minHeight: 48, padding: "8px 20px" },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { borderRadius: 10, boxShadow: "var(--e1)", border: "1px solid var(--card-border)", backgroundImage: "none" } },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600, borderRadius: 6 } } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 14 } } },
    MuiMenu: { styleOverrides: { paper: { borderRadius: 10, boxShadow: "var(--e3)" } } },
    MuiMenuItem: { styleOverrides: { root: { minHeight: 44, marginInline: 6, borderRadius: 6, fontSize: "0.875rem" } } },
    MuiOutlinedInput: {
      styleOverrides: { root: { borderRadius: 6, backgroundColor: "var(--bg-surface)" }, notchedOutline: { borderColor: "var(--border-strong)" } },
    },
    MuiTooltip: { styleOverrides: { tooltip: { borderRadius: 6, fontSize: "0.75rem" } } },
    MuiLinearProgress: { styleOverrides: { root: { height: 6, borderRadius: 3 }, bar: { borderRadius: 3 } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 8, border: "1px solid var(--border)" } } },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderColor: "var(--border)",
          padding: "9px 12px",
          fontSize: "0.875rem",
          "&:first-of-type": { paddingLeft: 20 },
          "&:last-of-type": { paddingRight: 20 },
        },
        head: { color: "var(--text-2)", fontWeight: 600, fontSize: "0.8125rem", whiteSpace: "nowrap", paddingTop: 9, paddingBottom: 9, backgroundColor: "var(--bg-subtle)" },
      },
    },
  },
});

export default theme;
