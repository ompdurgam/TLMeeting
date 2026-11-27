"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo } from "react";
import { api, errorMessage, setApiOffice } from "@/lib/apiClient";
import type { Department } from "@/types/domain";
import type { AdminData, LiveSession, PortalData } from "@/types/portal";
import { useToast } from "./ToastProvider";

type Portal = PortalData & { deptById: (id: string) => Department };
export const PortalCtx = createContext<Portal | null>(null);

const UNKNOWN: Department = { id: "", name: "Unknown department", short: "Unknown", color: "var(--text-3)", hod: "—", nodal: "—", index: 0, rank: 0, trend: 0, total: 0, completed: 0, pending: 0, overdue: 0, avgDays: 0, ageing: [0, 0, 0, 0] };
let channel: BroadcastChannel | null = null;
/** One channel per page: a channel does not hear its own messages. */
const tabs = () => (typeof BroadcastChannel === "undefined" ? null : (channel ??= new BroadcastChannel("tl-portal")));
const keyFor = (d: Pick<PortalData, "office" | "role">) => ["portal", d.office.id, d.role];

/** The office's records. The first copy comes with the page; after that they are read again when something changes. */
export default function PortalProvider({ initial, children }: { initial: PortalData; children: React.ReactNode }) {
  const client = useQueryClient();
  const key = keyFor(initial);
  setApiOffice(initial.office.id);
  const { data } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const next = await api<PortalData>("GET", "/portal");
      // Another tab switched office or role: keep showing what this page opened with
      return next.office.id === initial.office.id && (next.role === initial.role || (!next.dept && !initial.dept)) ? next : (client.getQueryData<PortalData>(key) ?? initial);
    },
    initialData: initial,
  });

  // Other tabs (a wall display, for example) follow what is done here
  useEffect(() => {
    const channel = tabs();
    const refresh = () => void client.invalidateQueries();
    channel?.addEventListener("message", refresh);
    return () => channel?.removeEventListener("message", refresh);
  }, [client]);

  const value = useMemo<Portal>(() => {
    const byId = new Map(data.departments.map((d) => [d.id, d]));
    return { ...data, deptById: (id) => byId.get(id) ?? UNKNOWN };
  }, [data]);
  return <PortalCtx.Provider value={value}>{children}</PortalCtx.Provider>;
}

/** Departments, meetings, agenda and action points of the chair's office in use. */
export function usePortal(): Portal {
  const portal = useContext(PortalCtx);
  if (!portal) throw new Error("usePortal must be used inside PortalProvider");
  return portal;
}

/** Action points, optionally of one department. */
export function useActionPoints(onlyDept?: string) {
  const { actionPoints } = usePortal();
  return useMemo(() => (onlyDept ? actionPoints.filter((a) => a.dept === onlyDept) : actionPoints), [actionPoints, onlyDept]);
}

/** The live meeting, kept up to date for wall displays. */
export function useLiveSession(): LiveSession {
  const { live, office } = usePortal();
  return useQuery({ queryKey: ["live", office.id], queryFn: () => api<LiveSession>("GET", "/live"), initialData: live, refetchInterval: 3000, staleTime: 0 }).data;
}

export function useAdminData(initial: AdminData) {
  return useQuery({ queryKey: ["admin"], queryFn: () => api<AdminData>("GET", "/admin"), initialData: initial }).data;
}

/**
 * Runs a change and refreshes what is on screen. Failures are shown as a message; the result is then null.
 * const run = useChange(); if (await run(() => api("POST", ...))) toast("Saved");
 */
export function useChange() {
  const client = useQueryClient();
  const toast = useToast();
  return async <T,>(work: () => Promise<T>): Promise<{ data: T } | null> => {
    try {
      const data = await work();
      await client.invalidateQueries();
      tabs()?.postMessage("changed");
      return { data };
    } catch (e) {
      toast(errorMessage(e), "error");
      return null;
    }
  };
}
