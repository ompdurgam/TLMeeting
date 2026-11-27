import type { Role } from "@/types/domain";

/** What each role is called and where it starts. Who holds the role comes from the database. */
export const roleInfo: Record<Role, { label: string; home: string }> = {
  chair: { label: "Chair", home: "/chair" },
  section: { label: "Meeting Section", home: "/section" },
  dept: { label: "Department Officer", home: "/dept" },
  admin: { label: "System Admin", home: "/admin" },
};
export const ROLES = Object.keys(roleInfo) as Role[];
export const isRole = (x: unknown): x is Role => ROLES.includes(x as Role);
