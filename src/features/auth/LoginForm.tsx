"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Form";
import { Alert } from "@/components/ui/Overlay";
import { api, errorMessage } from "@/lib/apiClient";
import type { Workplace } from "@/types/portal";

/** User ID and password, then a choice of office when the person has more than one. */
export default function LoginForm({ waiting }: { waiting: Workplace[] }) {
  const [places, setPlaces] = useState<Workplace[]>(waiting);
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [expired, setExpired] = useState(false);
  useEffect(() => setExpired(new URLSearchParams(window.location.search).get("state") === "expired"), []);

  const enter = (home: string, mustChange: boolean) => window.location.assign(mustChange ? "/account?first=1" : home);
  const [mustChange, setMustChange] = useState(false);

  const signIn = async () => {
    setBusy(true);
    setProblem(null);
    try {
      const r = await api<{ workplaces: Workplace[]; mustChange: boolean }>("POST", "/auth/login", { id, password });
      setPassword("");
      setExpired(false);
      if (r.workplaces.length === 1) return enter(r.workplaces[0].home, r.mustChange);
      setMustChange(r.mustChange);
      setPlaces(r.workplaces);
    } catch (e) {
      setProblem(errorMessage(e));
    }
    setBusy(false);
  };

  const choose = async (w: Workplace) => {
    setBusy(true);
    try {
      await api("POST", "/auth/workplace", { id: w.id });
      enter(w.home, mustChange);
    } catch (e) {
      setProblem(errorMessage(e));
      setPlaces([]);
      setBusy(false);
    }
  };

  if (places.length) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-bold tracking-tight text-t1">Choose your office</h2>
          <p className="text-sm text-t2">
            You see only the meetings, departments and action points of the office you choose.
          </p>
        </div>
        {problem && <Alert tone="error" title={problem} />}
        <ul className="space-y-2.5">
          {places.map((w) => (
            <li key={w.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => choose(w)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-bd bg-surface p-4 text-left shadow-2xs transition-all hover:border-primary-500/60 hover:bg-primary-50/40 disabled:opacity-50 cursor-pointer"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-semibold text-t1">{w.title}</span>
                  <span className="text-xs text-t2">{w.place}</span>
                </span>
                <span className="shrink-0 rounded-full bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">
                  {w.level}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight text-t1">Sign in</h2>
        <p className="text-sm text-t2">Use your user ID, email, or mobile number and password.</p>
      </div>

      {expired && !problem && (
        <Alert tone="warning" title="Your session expired">
          Sign in again to continue.
        </Alert>
      )}

      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          signIn();
        }}
      >
        <Input
          label="User ID, Email, or Mobile"
          name="username"
          required
          value={id}
          onChange={(e) => setId(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={160}
        />
        <div className="flex flex-col gap-1.5">
          <Input
            label="Password"
            name="password"
            type={shown ? "text" : "password"}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            maxLength={128}
          />
          <button
            type="button"
            aria-pressed={shown}
            onClick={() => setShown(!shown)}
            className="self-start text-xs font-semibold text-primary-600 hover:underline cursor-pointer"
          >
            {shown ? "Hide password" : "Show password"}
          </button>
        </div>

        {problem && <Alert tone="error" title={problem} />}

        <Button size="l" full type="submit" loading={busy} disabled={!id.trim() || !password}>
          Sign in
        </Button>
      </form>

      <p className="text-xs text-t3">Forgot your password? Ask your administrator for a temporary one.</p>
    </div>
  );
}
