"use client";

import { usePortal } from "@/providers/PortalProvider";
import MuiButton from "@mui/material/Button";
import Switch from "@mui/material/Switch";
import { Languages, LogOut, Moon } from "@/components/icons";
import { usePrefs } from "@/providers/PreferencesProvider";
import s from "@/features/mobile/mobile.module.css";
import { TopBar } from "@/features/mobile/shared";

export default function ProfileScreen({ onLogout }: { onLogout: () => void }) {
  const { person } = usePortal();
  const prefs = usePrefs();
  const { set } = prefs;
  return (
    <>
      <TopBar title="Profile" />
      <div className={s.body}>
        <div className={s.profile}>
          <span className={s.avatar} aria-hidden>{person.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</span>
          <span className="stack g4">
            <span className="h3">{person.name}</span>
            <span className="caption muted">{person.designation}</span>
          </span>
        </div>
        <ul className={s.settings}>
          <li>
            <span className="row g8">
              <Moon size={18} aria-hidden /> Dark mode
            </span>
            <Switch  checked={prefs.theme === "dark"} onChange={(e) => set({ theme: e.target.checked ? "dark" : "light" })} slotProps={{ input: { "aria-label": "Dark mode", role: "switch" } }} />
          </li>
          <li>
            <span className="row g8">
              <Languages size={18} aria-hidden /> Language
            </span>
            <span className="muted">{prefs.lang === "en" ? "English" : "हिन्दी"}</span>
          </li>
        </ul>
        <MuiButton variant="outlined" className={s.secondary} onClick={onLogout}>
          <LogOut size={18} aria-hidden /> Sign out
        </MuiButton>
        <p className={s.footNote}>TL Meeting v1.0</p>
      </div>
    </>
  );
}
