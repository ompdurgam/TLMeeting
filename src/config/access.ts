import type { Role } from "@/types/domain";

/** Screens that belong to one role set that role; shared screens (Meetings, Action Points…) keep the last one. */
const owned: [string, Role][] = [
  ["/chair", "chair"],
  ["/approval", "chair"],
  ["/section", "section"],
  ["/review", "section"],
  ["/live", "section"],
  ["/meetings/new", "section"],
  ["/dept", "dept"],
  ["/admin", "admin"],
  ["/m", "dept"],
];

/** Pages with cross-department information, and the roles that may open them. */
const restricted: [string, Role[]][] = [
  ["/departments", ["chair", "section"]],
  ["/archive", ["chair", "section"]],
  ["/reports", ["chair", "section"]],
  ["/ask", ["chair", "section"]],
];

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);
export const roleForPath = (path: string) => owned.find(([p]) => under(path, p))?.[1] ?? null;
export const mayOpen = (path: string, role: Role) => restricted.find(([p]) => under(path, p))?.[1].includes(role) ?? true;
