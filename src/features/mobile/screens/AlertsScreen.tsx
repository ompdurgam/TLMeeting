"use client";

import { usePortal } from "@/providers/PortalProvider";
import MuiButton from "@mui/material/Button";
import Tap from "@/components/ui/Tap";
import { useState } from "react";
import { Bell, CalendarDays, Check } from "@/components/icons";
import s from "@/features/mobile/mobile.module.css";
import { TopBar, type Go } from "@/features/mobile/shared";

export default function AlertsScreen({ go }: { go: Go }) {
  const { notes } = usePortal();
  const alerts = notes.map((n) => ({ key: n.id, id: /AP-[\w-]+/.exec(`${n.title} ${n.body}`)?.[0] ?? "", kind: n.escalation ? "overdue" : /approved/i.test(n.title) ? "ok" : /agenda|proceedings/i.test(n.title) ? "meeting" : "due", escalation: n.escalation, title: n.title, text: n.body, time: n.time, unread: n.unread }));
  const [read, setRead] = useState<string[]>([]);
  return (
    <>
      <TopBar
        title="Notifications"
        action={
          <MuiButton variant="text" className={s.link} onClick={() => setRead(alerts.map((a) => a.title))}>
            Mark all read
          </MuiButton>
        }
      />
      <div className={s.bodyFlush}>
        {["Today", "Earlier"].map((grp) => (
          <section key={grp}>
            <h3 className={s.group}>{grp}</h3>
            <ul className={s.alerts}>
              {alerts
                .filter((a) => (grp === "Today" ? a.unread : !a.unread))
                .map((a) => {
                  const unread = a.unread && !read.includes(a.title);
                  return (
                    <li key={a.key}>
                      <Tap
                        className={`${unread ? s.alertUnread : s.alert} ${a.escalation ? s.alertEsc : ""}`}
                        onClick={() => {
                          setRead((r) => [...r, a.title]);
                          if (a.id) go("detail", a.id);
                          else go("agenda");
                        }}
                      >
                        <span className={`${s.alertIcon} ${s[`k_${a.kind}`]}`}>
                          {a.kind === "meeting" ? <CalendarDays size={18} /> : a.kind === "ok" ? <Check size={18} /> : <Bell size={18} />}
                        </span>
                        <span className="stack g4 grow">
                          <span className="row between g8">
                            <span className="strong body-m">{a.title}</span>
                            <span className="caption faint">{a.time}</span>
                          </span>
                          <span className="caption muted">{a.text}</span>
                        </span>
                        {unread && <i className={s.unreadDot} aria-label="Unread" />}
                      </Tap>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
