"use client";

import { useChange, usePortal } from "@/providers/PortalProvider";
import { api } from "@/lib/apiClient";
import Badge from "@mui/material/Badge";
import BottomNavigationAction from "@mui/material/BottomNavigationAction";
import BottomNavigation from "@mui/material/BottomNavigation";
import Tap from "@/components/ui/Tap";
import Link from "@/components/ui/AppLink";
import { useEffect, useState } from "react";
import { Bell, CalendarDays, ClipboardList, Home, UserRound, Wifi, type AppIcon } from "@/components/icons";
import type { ActionStatus } from "@/types/domain";
import s from "./mobile.module.css";
import type { Screen } from "./shared";
import ActionsScreen from "./screens/ActionsScreen";
import AgendaScreen from "./screens/AgendaScreen";
import AlertsScreen from "./screens/AlertsScreen";
import DetailScreen from "./screens/DetailScreen";
import ExtensionScreen from "./screens/ExtensionScreen";
import HomeScreen from "./screens/HomeScreen";
import LoginScreen from "./screens/LoginScreen";
import ProfileScreen from "./screens/ProfileScreen";
import UpdateScreen from "./screens/UpdateScreen";
import VoiceScreen from "./screens/VoiceScreen";
import WhatsAppScreen from "./screens/WhatsAppScreen";

const screens: Screen[] = ["wa", "login", "home", "agenda", "actions", "detail", "update", "voice", "alerts", "extension", "profile"];
const tabOf: Partial<Record<Screen, Screen>> = { detail: "actions", update: "actions", voice: "actions", extension: "actions" };

export default function MobileApp() {
  const { departmentItems: items, notes, demo } = usePortal();
  const unread = notes.filter((n) => n.unread).length;
  const run = useChange();
  const [screen, setScreen] = useState<Screen>(demo ? "login" : "home");
  const [, setHistory] = useState<Screen[]>([]);
  const [itemId, setItemId] = useState(items[1]?.id ?? items[0]?.id ?? "");
  const item = items.find((x) => x.id === itemId) ?? items[0];
  const signOut = async () => {
    await api("POST", "/auth/logout").catch(() => {});
    window.location.assign("/login");
  };

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const sc = p.get("s") as Screen | null;
    if (sc && screens.includes(sc)) setScreen(sc);
    const id = p.get("id");
    if (id && items.some((x) => x.id === id)) setItemId(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- reads the address once

  const go = (next: Screen, id?: string) => {
    if (id) setItemId(id);
    setHistory((h) => [...h, screen]);
    setScreen(next);
  };
  const tab = (next: Screen) => {
    setHistory([]);
    setScreen(next);
  };
  const back = () => {
    setHistory((h) => {
      const prev = h[h.length - 1] ?? "home";
      setScreen(prev);
      return h.slice(0, -1);
    });
  };
  const report = (id: string, status: ActionStatus, remark = "") => run(() => api("POST", "/department-items/submit", { via: "Mobile", items: [{ id, status, remark }] })).then(Boolean);
  const requestExtension = (id: string, requested: string, reason: string) => run(() => api("POST", "/extensions", { actionPoint: id, requested, reason: "Other", explanation: reason })).then(Boolean);

  const activeTab = tabOf[screen] ?? screen;

  return (
    <div className={s.stage}>
      {demo && (<aside className={s.aside} aria-label="Mobile screens">
        <span className="label muted">TL Mobile · M1–M9</span>
        <p className="body-m muted">Department Officer app. Pick a screen or use the phone.</p>
        {[
          ["wa", "Start · WhatsApp reminder"],
          ["login", "M1 · Login"],
          ["home", "M2 · Home"],
          ["agenda", "M3 · Agenda"],
          ["actions", "M4 · Action list"],
          ["detail", "M5 · Action detail"],
          ["update", "M6 · Update status"],
          ["voice", "M7 · Voice update"],
          ["alerts", "M8 · Notifications"],
          ["extension", "M9 · Extension"],
        ].map(([id, label]) => (
          <Tap key={id} className={screen === id ? s.jumpOn : s.jump} onClick={() => tab(id as Screen)}>
            {label}
          </Tap>
        ))}
        <Link href="/" className={s.jump}>
          ← Prototype hub
        </Link>
      </aside>)}

      <div className={s.phone}>
        {demo && (<div className={s.statusBar} aria-hidden>
          <span>10:42</span>
          <span className="row g4">
            <Wifi size={14} /> <span>4G</span> <span className={s.batt} />
          </span>
        </div>)}
        <div className={s.screen}>
          {screen === "wa" && demo && <WhatsAppScreen onOpen={(sc) => tab(sc)} />}
          {screen === "login" && demo && <LoginScreen onDone={() => tab("home")} />}
          {screen === "home" && <HomeScreen items={items} go={go} />}
          {screen === "agenda" && <AgendaScreen items={items} go={go} />}
          {screen === "actions" && <ActionsScreen items={items} go={go} />}
          {screen === "detail" && item && <DetailScreen item={item} back={back} go={go} />}
          {screen === "update" && item && <UpdateScreen item={item} back={back} onSave={(st, remark) => report(item.id, st, remark)} />}
          {screen === "voice" && item && <VoiceScreen item={item} back={back} onSave={(remark) => report(item.id, "In Progress", remark)} />}
          {screen === "alerts" && <AlertsScreen go={go} />}
          {screen === "extension" && item && <ExtensionScreen item={item} back={back} onSave={(date, reason) => requestExtension(item.id, date, reason)} />}
          {screen === "profile" && <ProfileScreen onLogout={demo ? () => tab("login") : signOut} />}
        </div>
        {screen !== "login" && screen !== "wa" && (
          <BottomNavigation component="nav" showLabels aria-label="Main" className={s.bottomNav} value={activeTab} onChange={(_, v: Screen) => tab(v)}>
            {(
              [
                ["home", "Home", Home],
                ["agenda", "Agenda", CalendarDays],
                ["actions", "Actions", ClipboardList],
                ["alerts", "Alerts", Bell],
                ["profile", "Profile", UserRound],
              ] as [Screen, string, AppIcon][]
            ).map(([id, label, Icon]) => (
              <BottomNavigationAction
                key={id}
                value={id}
                label={label}
                aria-current={activeTab === id ? "page" : undefined}
                className={activeTab === id ? s.navOn : s.nav}
                icon={
                  <span className={s.navIcon}>
                    <Badge badgeContent={id === "alerts" ? unread : 0} color="error">
                      <Icon size={22} aria-hidden />
                    </Badge>
                  </span>
                }
              />
            ))}
          </BottomNavigation>
        )}
      </div>
    </div>
  );
}
