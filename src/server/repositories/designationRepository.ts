import "server-only";
import { select } from "@/server/db/pool";
import type { Designation } from "@/types/portal";

export const designationRepository = {
  /** Every designation, cadre by cadre, each cadre from lowest to highest. */
  async list(): Promise<Designation[]> {
    return select<Designation>("SELECT name, name_hi AS nameHi, cadre FROM master_designations ORDER BY sort_order");
  },
};
