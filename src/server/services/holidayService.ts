import "server-only";
import { holidayRepository } from "@/server/repositories/holidayRepository";
import { toDmy } from "@/lib/dates";
import type { Holiday } from "@/types/portal";

/** The year's Government of Chhattisgarh holidays, as last stored by `npm run holidays:sync`. */
export async function listHolidays(year: number): Promise<{ holidays: Holiday[]; fetchedAt: string | null }> {
  const [rows, fetched] = await Promise.all([holidayRepository.list(year), holidayRepository.fetchedAt(year)]);
  return { holidays: rows.map((r) => ({ ...r, date: toDmy(r.date) })), fetchedAt: fetched.at };
}
