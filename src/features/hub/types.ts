import type { Role } from "@/types/domain";

export type OfficeSummary = { id: string; designation: string; scope: string };
export type RolePerson = { role: Role; name: string; designation: string };
