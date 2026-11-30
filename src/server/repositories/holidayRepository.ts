import "server-only";
import { select } from "@/server/db/pool";
import type { Holiday } from "@/types/portal";

/** master_holidays is filled by scripts/db/sync-holidays.mjs (npm run holidays:sync); the portal only reads it. */
export const holidayRepository = {
  async list(year: number): Promise<Holiday[]> {
    return select<Holiday>(
      "SELECT DATE_FORMAT(holiday_date, '%Y-%m-%d') AS date, name, name_hi AS nameHi, category, letter_url AS letterUrl FROM master_holidays WHERE holiday_date BETWEEN ? AND ? ORDER BY holiday_date, category, name",
      [`${year}-01-01`, `${year}-12-31`],
    );
  },
  /** When the year was last read from the state calendar, or null if never. */
  async fetchedAt(year: number): Promise<{ at: string | null }> {
    const [row] = await select<{ at: string | null }>("SELECT DATE_FORMAT(MAX(fetched_at), '%d-%m-%Y %H:%i') AS at FROM master_holidays WHERE holiday_date BETWEEN ? AND ?", [`${year}-01-01`, `${year}-12-31`]);
    return { at: row?.at ?? null };
  },
};
