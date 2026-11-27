"use client";

import LoginForm from "./LoginForm";
import type { Workplace } from "@/types/portal";
import { Bell, Lock, Mic, ListChecks, Moon, Sun } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Emblem } from "@/components/layout/Shell";
import { usePrefs, type Scale } from "@/providers/PreferencesProvider";

export default function LoginView({ demo, waiting }: { demo?: boolean; waiting: Workplace[] }) {
  const prefs = usePrefs();
  const scales: { v: Scale; l: string; n: string }[] = [
    { v: 0.9, l: "A−", n: "Smaller text" },
    { v: 1, l: "A", n: "Default text size" },
    { v: 1.15, l: "A+", n: "Larger text" },
  ];

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12 bg-canvas text-t1">
      {/* Left Brand Panel */}
      <aside className="relative flex flex-col justify-between gap-8 bg-primary-700 p-8 text-on-primary sm:p-12 lg:col-span-5">
        <div className="flex items-center gap-3.5">
          <div className="rounded-2xl bg-on-primary/10 p-1.5 backdrop-blur">
            <Emblem size={48} />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-wide">Government of [State]</span>
            <span className="text-xs text-on-primary/80">State · Department · District · Zila Panchayat</span>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">TL Meeting Management Portal</h1>
            <p className="text-lg font-medium text-on-primary/85" translate="no">
              {prefs.lang === "hi" ? "TL Meeting Management Portal" : "टीएल बैठक प्रबंधन पोर्टल"}
            </p>
          </div>

          <ul className="space-y-3.5 text-sm">
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-on-primary/15">
                <Mic size={18} aria-hidden />
              </span>
              <span>AI-powered meeting minutes &amp; action detection</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-on-primary/15">
                <ListChecks size={18} aria-hidden />
              </span>
              <span>Department-wise TL pendency &amp; ATR monitoring</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-on-primary/15">
                <Bell size={18} aria-hidden />
              </span>
              <span>Automated WhatsApp &amp; SMS follow-up</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-on-primary/70">Designed and hosted by National Informatics Centre</p>
      </aside>

      {/* Right Sign-In Panel */}
      <section className="flex flex-col items-center justify-between p-6 sm:p-10 lg:col-span-7">
        <div className="flex w-full max-w-md flex-wrap items-center justify-end gap-2">
          <div
            role="group"
            aria-label="Language"
            className="inline-flex rounded-lg border border-bd bg-sunken p-0.5 text-xs"
          >
            {[
              { v: "en" as const, l: "English" },
              { v: "hi" as const, l: "हिन्दी" },
            ].map((x) => (
              <button
                key={x.v}
                type="button"
                aria-pressed={prefs.lang === x.v}
                onClick={() => prefs.set({ lang: x.v })}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  prefs.lang === x.v ? "bg-surface text-primary-600 shadow-2xs font-semibold" : "text-t2 hover:text-t1"
                }`}
              >
                {x.l}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Text size"
            className="inline-flex rounded-lg border border-bd bg-sunken p-0.5 text-xs"
          >
            {scales.map((x) => (
              <button
                key={x.v}
                type="button"
                aria-pressed={prefs.scale === x.v}
                aria-label={x.n}
                onClick={() => prefs.set({ scale: x.v })}
                className={`rounded-md px-2 py-1 font-medium transition-colors cursor-pointer ${
                  prefs.scale === x.v ? "bg-surface text-primary-600 shadow-2xs font-semibold" : "text-t2 hover:text-t1"
                }`}
              >
                {x.l}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => prefs.set({ theme: prefs.theme === "dark" ? "light" : "dark" })}
            aria-label={prefs.theme === "dark" ? "Light mode" : "Dark mode"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-bd bg-surface text-t2 hover:bg-sunken hover:text-t1 cursor-pointer"
          >
            {prefs.theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>

        <div className="my-auto w-full max-w-md rounded-2xl border border-bd bg-surface p-6 shadow-md sm:p-8">
          {demo ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <h2 className="text-2xl font-bold text-t1">Demonstration</h2>
                <p className="text-sm text-t2">Sign-in is off. Everything here is sample data.</p>
              </div>
              <Button size="l" full href="/">
                Look around
              </Button>
            </div>
          ) : (
            <LoginForm waiting={waiting} />
          )}

          <p className="mt-6 flex items-center gap-1.5 border-t border-bd pt-4 text-xs text-t3">
            <Lock size={13} aria-hidden />
            Authorised government users only. All activity is logged.
          </p>
        </div>

        <div />
      </section>
    </div>
  );
}
