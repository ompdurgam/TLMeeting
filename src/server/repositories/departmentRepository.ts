import "server-only";
import { execute, fromJson, select, type Db } from "@/server/db/pool";
import { departmentColors } from "@/theme/colors";
import type { Department } from "@/types/domain";
import type { DepartmentUpdate } from "@/types/portal";

type Row = {
  id: string; name: string; name_hi: string; short_name: string; color_key: keyof typeof departmentColors; hod: string; nodal_officer: string; performance_index: number; performance_rank: number;
  rank_change: number; total: number; completed: number; pending: number; overdue: number; avg_days: number; ageing: unknown;
};

const map = (r: Row): Department & { nameHi: string } => ({
  id: r.id,
  name: r.name,
  nameHi: r.name_hi,
  short: r.short_name,
  color: departmentColors[r.color_key] ?? departmentColors.planning,
  hod: r.hod,
  nodal: r.nodal_officer,
  index: r.performance_index,
  rank: r.performance_rank,
  trend: r.rank_change,
  total: r.total,
  completed: r.completed,
  pending: r.pending,
  overdue: r.overdue,
  avgDays: r.avg_days,
  ageing: fromJson<Department["ageing"]>(r.ageing),
});

type Details = { name: string; nameHi: string; short: string; hod: string; nodal: string };

export const departmentRepository = {
  async add(d: Details & { id: string; office: string; colour: string; order: number }, db: Db) {
    await execute("INSERT INTO departments SET ?", [{ id: d.id, office_id: d.office, name: d.name, name_hi: d.nameHi, short_name: d.short, color_key: d.colour, hod: d.hod, nodal_officer: d.nodal, performance_index: 0, performance_rank: 0, rank_change: 0, total: 0, completed: 0, pending: 0, overdue: 0, avg_days: 0, ageing: "[0,0,0,0]", sort_order: d.order }], db);
    await execute("INSERT INTO department_updates (office_id, dept_id, state, done, total, sort_order) VALUES (?)", [[d.office, d.id, "Not submitted", 0, 0, d.order]], db);
  },
  async edit(id: string, d: Details, db: Db) {
    await execute("UPDATE departments SET name = ?, name_hi = ?, short_name = ?, hod = ?, nodal_officer = ? WHERE id = ?", [d.name, d.nameHi, d.short, d.hod, d.nodal, id], db);
  },
  async list(office: string) {
    return (await select<Row>("SELECT * FROM departments WHERE office_id = ? ORDER BY sort_order", [office])).map(map);
  },
  async updates(office: string): Promise<DepartmentUpdate[]> {
    return select("SELECT dept_id AS dept, state, done, total FROM department_updates WHERE office_id = ? ORDER BY sort_order", [office]);
  },
  async counts(): Promise<{ office: string; n: number }[]> {
    return select("SELECT office_id AS office, COUNT(*) AS n FROM departments GROUP BY office_id");
  },
};
