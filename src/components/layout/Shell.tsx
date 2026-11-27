"use client";

import type { Workplace } from "@/types/portal";
import { useChange, usePortal } from "@/providers/PortalProvider";
import Link from "@/components/ui/AppLink";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  Contrast,
  Eye,
  HelpCircle,
  Landmark,
  LifeBuoy,
  LogOut,
  Menu as MenuIcon,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  User,
  WifiOff,
  X,
} from "@/components/icons";
import { nav, roleIcons } from "@/config/navigation";
import { ROLES, roleInfo } from "@/config/roles";
import { api } from "@/lib/apiClient";
import type { OfficeChoice } from "@/types/portal";
import type { Role } from "@/types/domain";
import { Avatar } from "@/components/ui/Card";
import Button, { IconButton } from "@/components/ui/Button";
import { useToast } from "@/providers/ToastProvider";
import { usePrefs, type Scale } from "@/providers/PreferencesProvider";

export function Emblem({ size = 40 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-xl bg-primary-600 text-on-primary shadow-xs"
      style={{ width: size, height: size }}
      aria-label="State emblem placeholder"
      role="img"
    >
      <svg viewBox="0 0 40 40" width={size * 0.7} height={size * 0.7} aria-hidden>
        <circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="1.5" />
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i * Math.PI * 2) / 24;
          const r = (n: number) => Math.round(n * 100) / 100;
          return (
            <line
              key={i}
              x1={r(20 + Math.cos(a) * 6)}
              y1={r(20 + Math.sin(a) * 6)}
              x2={r(20 + Math.cos(a) * 15)}
              y2={r(20 + Math.sin(a) * 15)}
              stroke="currentColor"
              strokeWidth="1"
            />
          );
        })}
        <circle cx="20" cy="20" r="4" fill="currentColor" />
      </svg>
    </span>
  );
}

const scales: { v: Scale; l: string; name: string }[] = [
  { v: 0.9, l: "A−", name: "Smaller text" },
  { v: 1, l: "A", name: "Default text size" },
  { v: 1.15, l: "A+", name: "Larger text" },
];

function LanguageToggle() {
  const prefs = usePrefs();
  return (
    <div
      role="group"
      aria-label="Language"
      className="inline-flex items-center rounded-lg bg-sunken p-0.5 border border-bd/60"
    >
      {[
        { v: "en" as const, l: "EN", aria: "English" },
        { v: "hi" as const, l: "हि", aria: "हिन्दी" },
      ].map((x) => {
        const active = prefs.lang === x.v;
        return (
          <button
            key={x.v}
            type="button"
            onClick={() => prefs.set({ lang: x.v })}
            aria-label={x.aria}
            aria-pressed={active}
            lang={x.v}
            className={`h-7 min-w-8 rounded-md px-2 text-xs font-semibold transition-all cursor-pointer ${
              active ? "bg-surface text-primary-600 shadow-2xs" : "text-t2 hover:text-t1"
            }`}
          >
            {x.l}
          </button>
        );
      })}
    </div>
  );
}

function TextSizeToggle() {
  const prefs = usePrefs();
  return (
    <div
      role="group"
      aria-label="Text size"
      className="inline-flex items-center rounded-lg bg-sunken p-0.5 border border-bd/60"
    >
      {scales.map((x) => {
        const active = prefs.scale === x.v;
        return (
          <button
            key={x.v}
            type="button"
            onClick={() => prefs.set({ scale: x.v })}
            aria-label={x.name}
            aria-pressed={active}
            className={`h-7 min-w-8 rounded-md px-2 text-xs font-semibold transition-all cursor-pointer ${
              active ? "bg-surface text-primary-600 shadow-2xs" : "text-t2 hover:text-t1"
            }`}
          >
            {x.l}
          </button>
        );
      })}
    </div>
  );
}

function ContrastAndTheme() {
  const prefs = usePrefs();
  return (
    <div className="inline-flex items-center gap-0.5">
      <IconButton
        icon={Contrast}
        label={prefs.contrast === "high" ? "Normal contrast" : "High contrast"}
        active={prefs.contrast === "high"}
        size={32}
        onClick={() => prefs.set({ contrast: prefs.contrast === "high" ? "normal" : "high" })}
      />
      <IconButton
        icon={prefs.theme === "dark" ? Sun : Moon}
        label={prefs.theme === "dark" ? "Light mode" : "Dark mode"}
        size={32}
        onClick={() => prefs.set({ theme: prefs.theme === "dark" ? "light" : "dark" })}
      />
    </div>
  );
}

function Header({ role, offices, onMenu }: { role: Role; offices: OfficeChoice[]; onMenu: () => void }) {
  const router = useRouter();
  const w = usePortal();
  const info = { user: w.person.name, designation: w.person.designation, ...roleInfo[role] };
  const run = useChange();
  const toast = useToast();
  const [userOpen, setUserOpen] = useState(false);
  const [displayOpen, setDisplayOpen] = useState(false);
  const [q, setQ] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  const displayRef = useRef<HTMLDivElement>(null);

  const unread = w.notes.filter((n) => n.unread).length;

  const signOut = async () => {
    await api("POST", "/auth/logout").catch(() => {});
    window.location.assign("/login");
  };

  const switchTo = async (p: Workplace) => {
    if (await run(() => api("POST", "/auth/workplace", { id: p.id }))) window.location.assign(p.home);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "Escape") {
        setUserOpen(false);
        setDisplayOpen(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false);
      if (displayRef.current && !displayRef.current.contains(e.target as Node)) setDisplayOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, []);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-bd bg-surface">
      {/* GIGW / NIC Top Utility Strip */}
      <div className="bg-primary-700 text-on-primary">
        <div className="mx-auto flex h-8 max-w-[1440px] items-center justify-between px-3 text-[11px] sm:px-5">
          <div className="flex items-center gap-2 truncate">
            <span className="font-semibold tracking-wide">Government of [State]</span>
            <span className="hidden sm:inline opacity-60">|</span>
            <span className="hidden sm:inline opacity-90 truncate">{w.office.org}</span>
          </div>
          <div className="flex items-center gap-3">
            <a href="#main" className="hidden md:inline hover:underline opacity-90">
              Skip to main content
            </a>
          </div>
        </div>
      </div>
      <div className="flex h-14 items-center gap-3 px-3 sm:px-5">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open navigation"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-t1 hover:bg-sunken md:hidden cursor-pointer"
        >
          <MenuIcon size={22} />
        </button>

        <Link href={info.home} className="flex items-center gap-2.5 shrink-0 group">
          <Emblem size={36} />
          <div className="hidden sm:flex flex-col leading-tight">
            <span className="text-sm font-bold text-t1 tracking-tight group-hover:text-primary-600 transition-colors">
              TL Meeting Portal
            </span>
            <span className="text-[11px] font-medium text-t2 truncate max-w-56">{w.office.org}</span>
          </div>
        </Link>

        {/* Search */}
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            router.push(
              role === "chair" || role === "section"
                ? `/archive?q=${encodeURIComponent(q)}`
                : `/actions?q=${encodeURIComponent(q)}`,
            );
          }}
          className="relative mx-auto flex h-9.5 w-full max-w-md flex-1 items-center rounded-lg border border-bd bg-canvas px-3 text-t2 transition-all focus-within:border-primary-600 focus-within:bg-surface focus-within:ring-2 focus-within:ring-primary-500/20"
        >
          <Search size={16} className="mr-2 shrink-0 text-t3" aria-hidden />
          <input
            ref={searchRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search meetings, TL items, files…"
            aria-label="Search meetings, action points, files"
            className="w-full bg-transparent text-sm text-t1 placeholder:text-t3 focus:outline-none"
          />
          <kbd className="hidden sm:inline-block ml-2 shrink-0 rounded border border-bd bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-t3">
            Ctrl K
          </kbd>
        </form>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {(role === "chair" || role === "section") && (
            <div className="hidden sm:block">
              <Button variant="ai" size="s" icon={Sparkles} href="/ask">
                Ask AI
              </Button>
            </div>
          )}

          {/* Desktop Display Controls */}
          <div className="hidden xl:flex items-center gap-1.5">
            <LanguageToggle />
            <TextSizeToggle />
            <ContrastAndTheme />
          </div>

          {/* Mobile/Tablet Display Popover */}
          <div ref={displayRef} className="relative xl:hidden">
            <IconButton
              icon={Eye}
              label="Language and display"
              size={32}
              active={displayOpen}
              onClick={() => setDisplayOpen((v) => !v)}
            />
            {displayOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl border border-bd bg-surface p-4 shadow-xl z-50 grid grid-cols-[auto_1fr] items-center gap-3">
                <span className="text-xs font-medium text-t2">Language</span>
                <div className="justify-self-end">
                  <LanguageToggle />
                </div>
                <span className="text-xs font-medium text-t2">Text size</span>
                <div className="justify-self-end">
                  <TextSizeToggle />
                </div>
                <span className="text-xs font-medium text-t2">Theme</span>
                <div className="justify-self-end">
                  <ContrastAndTheme />
                </div>
              </div>
            )}
          </div>

          <IconButton icon={Bell} label="Notifications" badge={unread} href="/notifications" />

          {/* User Menu */}
          <div ref={userRef} className="relative">
            <button
              type="button"
              onClick={() => setUserOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={userOpen}
              aria-label={`Account: ${info.user}, ${info.label}`}
              className="flex items-center gap-2 rounded-lg p-1 pr-2 text-left transition-colors hover:bg-sunken cursor-pointer"
            >
              <Avatar name={info.user} size={32} />
              <div className="hidden lg:flex flex-col leading-tight">
                <span className="text-xs font-semibold text-t1">{info.user}</span>
                <span className="text-[11px] text-t2 truncate max-w-36">{info.designation}</span>
              </div>
              <span className="hidden sm:inline-flex items-center rounded-md bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700">
                {info.label}
              </span>
              <ChevronDown size={15} className="hidden lg:block text-t3" aria-hidden />
            </button>

            {userOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-76 max-h-[80vh] overflow-y-auto rounded-xl border border-bd bg-surface p-1.5 shadow-xl z-50"
              >
                {w.demo && (
                  <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-t3">
                    Switch role (prototype)
                  </div>
                )}
                {w.demo &&
                  ROLES.map((r) => {
                    const Icon = roleIcons[r];
                    const active = r === role;
                    return (
                      <a
                        key={r}
                        href={roleInfo[r].home}
                        onClick={() => setUserOpen(false)}
                        className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                          active ? "bg-primary-50 text-primary-700 font-semibold" : "text-t1 hover:bg-sunken"
                        }`}
                      >
                        <Icon size={17} aria-hidden />
                        {roleInfo[r].label}
                      </a>
                    );
                  })}

                {w.demo && (role === "chair" || role === "section") && (
                  <>
                    <div className="my-1 h-px bg-bd" />
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-t3">
                      Chair office (prototype)
                    </div>
                    {offices.map((o) => {
                      const active = o.id === w.office.id;
                      return (
                        <a
                          key={o.id}
                          href={`${roleInfo[role].home}?office=${o.id}`}
                          onClick={() => setUserOpen(false)}
                          className={`flex items-start gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                            active ? "bg-primary-50 text-primary-700 font-semibold" : "text-t1 hover:bg-sunken"
                          }`}
                        >
                          <Landmark size={17} className="mt-0.5 shrink-0" aria-hidden />
                          <span className="flex flex-col leading-tight">
                            <span>{o.designation}</span>
                            <span className="text-xs text-t2 font-normal">{o.jurisdiction}</span>
                          </span>
                        </a>
                      );
                    })}
                  </>
                )}

                {w.workplaces.length > 1 && (
                  <>
                    <div className="my-1 h-px bg-bd" />
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-t3">
                      Switch office
                    </div>
                    {w.workplaces.map((p) => {
                      const active = p.home === info.home && p.place === w.office.org;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => switchTo(p)}
                          className={`flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                            active ? "bg-primary-50 text-primary-700 font-semibold" : "text-t1 hover:bg-sunken"
                          }`}
                        >
                          <Landmark size={17} className="mt-0.5 shrink-0" aria-hidden />
                          <span className="flex flex-col leading-tight">
                            <span>{p.title}</span>
                            <span className="text-xs text-t2 font-normal">{p.place}</span>
                          </span>
                        </button>
                      );
                    })}
                  </>
                )}

                <div className="my-1 h-px bg-bd" />
                <Link
                  href="/account"
                  onClick={() => setUserOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-t1 hover:bg-sunken"
                >
                  <User size={17} aria-hidden />
                  My account
                </Link>
                <Link
                  href="/help"
                  onClick={() => setUserOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-t1 hover:bg-sunken"
                >
                  <HelpCircle size={17} aria-hidden />
                  Help
                </Link>
                {w.canReset && (
                  <button
                    type="button"
                    onClick={async () => {
                      setUserOpen(false);
                      if (await run(() => api("POST", "/demo/reset"))) toast("Demo data reset", "info");
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-t1 hover:bg-sunken cursor-pointer"
                  >
                    <RotateCcw size={17} aria-hidden />
                    Reset demo data
                  </button>
                )}
                <button
                  type="button"
                  onClick={signOut}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-st-overdue hover:bg-st-overdue-bg/60 cursor-pointer"
                >
                  <LogOut size={17} aria-hidden />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

function NavContent({
  role,
  collapsed,
  onNavigate,
  onToggle,
}: {
  role: Role;
  collapsed: boolean;
  onNavigate: () => void;
  onToggle?: () => void;
}) {
  const path = usePathname();
  const w = usePortal();
  const counts = {
    overdue: Number(w.content.kpis.overdue),
    reviews: (w.proceedings === "review" ? 1 : 0) + (w.isState ? 1 : 0),
    mine: w.actionPoints.filter((a) => a.daysLeft < 0 && a.stage !== "Closed").length,
  };
  const items = nav[role].map((i) => ({ ...i, badge: i.badge && counts[i.badge] }));
  const isActive = (href: string) =>
    path === href ||
    (href !== "/" &&
      href !== "/admin" &&
      path.startsWith(href + "/") &&
      !items.some((i) => i.href !== href && path.startsWith(i.href) && i.href.length > href.length));

  return (
    <div className="flex h-full flex-col justify-between gap-2 p-2.5">
      <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden">
        {items.map((it) => {
          const active = isActive(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? "page" : undefined}
              aria-label={collapsed ? it.label : undefined}
              title={collapsed ? it.label : undefined}
              onClick={onNavigate}
              className={`group flex h-10 items-center gap-3 rounded-lg px-3 text-sm transition-all ${
                collapsed ? "justify-center px-0" : ""
              } ${
                active
                  ? "bg-primary-50 text-primary-700 font-semibold shadow-2xs ring-1 ring-primary-100"
                  : "text-t2 font-medium hover:bg-sunken hover:text-t1"
              }`}
            >
              <it.icon size={18} className="shrink-0" aria-hidden />
              {!collapsed && <span className="flex-1 truncate">{it.label}</span>}
              {!collapsed && it.badge ? (
                <span className="rounded-full bg-st-overdue-bg px-2 py-0.5 text-[11px] font-bold text-st-overdue tabular-nums">
                  {it.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-bd pt-2">
        <Link
          href="/help"
          onClick={onNavigate}
          title={collapsed ? "Help" : undefined}
          className={`flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
            collapsed ? "justify-center px-0" : ""
          } ${
            path === "/help"
              ? "bg-primary-50 text-primary-700 font-semibold"
              : "text-t2 hover:bg-sunken hover:text-t1"
          }`}
        >
          <LifeBuoy size={18} className="shrink-0" aria-hidden />
          {!collapsed && <span>Help</span>}
        </Link>

        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-t2 transition-colors hover:bg-sunken hover:text-t1 cursor-pointer ${
              collapsed ? "justify-center px-0" : ""
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen size={18} className="shrink-0" aria-hidden />
            ) : (
              <PanelLeftClose size={18} className="shrink-0" aria-hidden />
            )}
            {!collapsed && <span>Collapse</span>}
          </button>
        )}
      </div>
    </div>
  );
}

function Sidebar({ role, mobileOpen, onClose }: { role: Role; mobileOpen: boolean; onClose: () => void }) {
  const { sidebarCollapsed: collapsed, set } = usePrefs();
  return (
    <>
      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-t1/40 backdrop-blur-[1px]" onClick={onClose} aria-hidden />
          <aside className="relative z-10 flex h-full w-72 flex-col border-r border-bd bg-surface shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-bd px-4">
              <div className="flex items-center gap-2">
                <Emblem size={32} />
                <span className="text-sm font-bold text-t1">TL Meeting Portal</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-t2 hover:bg-sunken cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavContent role={role} collapsed={false} onNavigate={onClose} />
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden md:flex shrink-0 flex-col border-r border-bd bg-surface transition-all duration-200 sticky top-[5.5rem] h-[calc(100vh-5.5rem)] ${
          collapsed ? "w-[70px]" : "w-62"
        }`}
      >
        <NavContent
          role={role}
          collapsed={collapsed}
          onNavigate={() => {}}
          onToggle={() => set({ sidebarCollapsed: !collapsed })}
        />
      </aside>
    </>
  );
}

function OfflineBanner() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const forced = new URLSearchParams(window.location.search).get("state") === "offline";
    const update = () => setOffline(forced || !navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  if (!offline) return null;
  return (
    <div
      role="status"
      className="flex items-center gap-2.5 rounded-xl border border-st-due/30 bg-st-due-bg px-4 py-2.5 text-sm text-t1"
    >
      <WifiOff size={17} className="text-st-due shrink-0" aria-hidden />
      <span>
        <strong>You are offline.</strong> Changes cannot be saved until the connection returns.
      </span>
    </div>
  );
}

export default function Shell({ role, offices, children }: { role: Role; offices: OfficeChoice[]; children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const w = usePortal();
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-t1">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <Header role={role} offices={offices} onMenu={() => setMobileOpen(true)} />
      <div className="flex flex-1 min-w-0">
        <Sidebar role={role} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
        <div className="flex flex-1 flex-col min-w-0">
          <main
            id="main"
            tabIndex={-1}
            className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 focus:outline-none"
          >
            <OfflineBanner />
            {children}
          </main>
          <footer className="no-print mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-bd bg-surface/60 px-6 py-3 text-xs text-t3">
            <span>Designed and hosted by National Informatics Centre / State Data Centre</span>
            <div className="flex items-center gap-3">
              <span>Version 1.0</span>
              {w.uat && (
                <span className="rounded-full bg-st-due-bg px-2.5 py-0.5 font-medium text-st-due">
                  Acceptance testing · not for official records
                </span>
              )}
              {w.demo && (
                <span className="rounded-full bg-accent-50 px-2.5 py-0.5 font-medium text-accent-500">
                  Demonstration · sample data · sign-in is off
                </span>
              )}
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
