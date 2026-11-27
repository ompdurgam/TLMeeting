import Link from "@/components/ui/AppLink";
import { ArrowRight, Landmark } from "@/components/icons";
import { Emblem } from "@/components/layout/Shell";
import { roleIcons } from "@/config/navigation";
import { roleInfo } from "@/config/roles";
import type { OfficeSummary, RolePerson } from "./types";
import { screenIndex } from "@/config/screens";

const flows = [
  { n: 1, title: "1. Pre-Meeting & Agenda", desc: "Collect department ATRs, auto-pull overdue TL items & publish agenda", start: "/section" },
  { n: 2, title: "2. Department ATR Submission", desc: "Nodal officers submit status & proof before the TL meeting", start: "/dept" },
  { n: 3, title: "3. Live TL Meeting Room", desc: "Call departments in order, record decisions, extend deadlines & sync LEDs", start: "/live" },
  { n: 4, title: "4. Minutes & Chair Approval", desc: "Verify AI-drafted proceedings, eSign and issue to all departments", start: "/review" },
  { n: 5, title: "5. TL Pendency Register", desc: "Track every instruction by ageing, source (CM Helpline / Court) & proof", start: "/actions?as=section" },
  { n: 6, title: "6. Chair Command Center", desc: "Department compliance scorecard, escalations & Ask AI", start: "/chair" },
];

const withState = (href: string) => `${href}${href.includes("?") ? "&" : "?"}office=cs`;

export default function Hub({ offices, people }: { offices: OfficeSummary[]; people: RolePerson[] }) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero */}
      <header className="relative overflow-hidden rounded-lg border border-primary-700 bg-primary-700 p-6 text-on-primary sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
          <div className="shrink-0 rounded-lg bg-on-primary/10 p-2">
            <Emblem size={52} />
          </div>
          <div className="flex flex-col gap-2.5">
            <span className="text-xs font-semibold tracking-wider uppercase text-on-primary/80">
              Government of [State] · Digital Time-Limit (TL) Meeting System
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              TL Meeting Management Portal
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-on-primary/90 sm:text-base">
              Replace physical TL registers, scattered Excel sheets, and manual minutes with one accountable digital workflow — from pre-meeting ATR collection to live hall execution, AI-assisted proceedings, and closure tracking.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Link
                href="/chair"
                className="inline-flex items-center gap-2 rounded-xl bg-on-primary px-5 py-2.5 text-sm font-semibold text-primary-700 shadow-sm transition-transform hover:scale-[1.01]"
              >
                Open Chair Command Center <ArrowRight size={17} aria-hidden />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-on-primary/30 bg-on-primary/10 px-5 py-2.5 text-sm font-semibold text-on-primary backdrop-blur transition-colors hover:bg-on-primary/20"
              >
                Government Sign-in
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Chair Offices */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-xl font-bold text-t1">Chair Offices</h2>
          <p className="text-sm text-t2">
            Each chairperson has an isolated office workspace with its own departments, TL register, and meetings.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {offices.map((o) => (
            <a
              key={o.id}
              href={`/chair?office=${o.id}`}
              className="group flex items-center gap-3.5 rounded-xl border border-bd bg-surface p-4 shadow-xs transition-all hover:border-primary-500/50 hover:shadow-md"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 group-hover:bg-primary-600 group-hover:text-on-primary transition-colors">
                <Landmark size={20} aria-hidden />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-semibold text-t1 truncate">{o.designation}</span>
                <span className="text-xs text-t2 truncate">{o.scope}</span>
              </span>
              <ArrowRight size={16} className="shrink-0 text-t3 group-hover:text-primary-600 group-hover:translate-x-0.5 transition-all" aria-hidden />
            </a>
          ))}
        </div>
      </section>

      {/* Roles */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-xl font-bold text-t1">Role Workspaces</h2>
          <p className="text-sm text-t2">Jump directly into any role&apos;s redesigned TL workflow.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {people.map(({ role: r, name, designation }) => {
            const Icon = roleIcons[r];
            return (
              <a
                key={r}
                href={r === "chair" || r === "section" ? `${roleInfo[r].home}?office=cs` : roleInfo[r].home}
                className="group flex items-center gap-3.5 rounded-xl border border-bd bg-surface p-4 shadow-xs transition-all hover:border-primary-500/50 hover:shadow-md"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sunken text-primary-600 group-hover:bg-primary-50 transition-colors">
                  <Icon size={20} aria-hidden />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-semibold text-t1">{roleInfo[r].label}</span>
                  <span className="text-xs text-t2 truncate">{name} · {designation}</span>
                </span>
                <ArrowRight size={16} className="shrink-0 text-t3 group-hover:text-primary-600 transition-colors" aria-hidden />
              </a>
            );
          })}
        </div>
      </section>

      {/* End-to-end TL Flow */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-xl font-bold text-t1">End-to-End TL Meeting Flow</h2>
          <p className="text-sm text-t2">Walk through the digitized weekly TL cycle step by step.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {flows.map((f) => (
            <a
              key={f.n}
              href={withState(f.start)}
              className="group flex items-start gap-3.5 rounded-xl border border-bd bg-surface p-4 shadow-xs transition-all hover:border-primary-500/50 hover:shadow-md"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-xs font-bold text-on-primary">
                {f.n}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-sm font-semibold text-t1 group-hover:text-primary-600 transition-colors">{f.title}</span>
                <span className="text-xs text-t2 leading-relaxed">{f.desc}</span>
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* Quick Screen Index */}
      <section className="flex flex-col gap-3 rounded-xl border border-bd bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-t1">All Screens</h2>
          <span className="text-xs font-medium text-t2">{screenIndex.length} screens</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {screenIndex.map((x) => (
            <a
              key={x.href}
              href={withState(x.href)}
              className="flex items-center justify-between gap-2 rounded-lg border border-bd/70 bg-subtle/50 px-3 py-2 text-xs transition-colors hover:border-primary-500/40 hover:bg-primary-50/40"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="rounded bg-sunken px-1.5 py-0.5 font-mono text-[10px] font-semibold text-t2">
                  {x.code}
                </span>
                <span className="font-medium text-t1 truncate">{x.title}</span>
              </div>
              {x.role && <span className="shrink-0 text-[10px] text-t3">{x.role}</span>}
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
