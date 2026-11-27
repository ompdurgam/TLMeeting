"use client";

import { useEffect } from "react";
import { ThemeProvider, useColorScheme } from "@mui/material/styles";
import { usePrefs } from "@/providers/PreferencesProvider";
import theme from "./theme";

/** Our own preferences (header toggles) are the source of truth; MUI's colour scheme follows them. */
function SyncScheme() {
  const { theme: mode, ready } = usePrefs();
  const { setMode } = useColorScheme();
  useEffect(() => {
    if (ready) setMode(mode);
  }, [mode, ready, setMode]);
  return null;
}

export default function MuiProvider({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider theme={theme} defaultMode="light" storageManager={null} disableTransitionOnChange>
      <SyncScheme />
      {children}
    </ThemeProvider>
  );
}
