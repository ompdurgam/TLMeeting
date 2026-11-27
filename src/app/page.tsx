import { redirect } from "next/navigation";
import { demoMode } from "@/config/env";
import { roleInfo } from "@/config/roles";
import Hub from "@/features/hub/Hub";
import { currentContext } from "@/server/http/context";
import { listOffices, listPeople } from "@/server/services/officeService";

export const dynamic = "force-dynamic";

/** The start page: each person's own dashboard. In demo mode, a list of everything to look at. */
export default async function Page() {
  if (!demoMode()) redirect(roleInfo[(await currentContext()).role].home);
  const [offices, people] = await Promise.all([listOffices(), listPeople()]);
  return <Hub offices={offices} people={people} />;
}
