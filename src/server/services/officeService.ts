import "server-only";
import { ROLES } from "@/config/roles";
import { personFor } from "@/server/http/context";
import { officeRepository } from "@/server/repositories/officeRepository";

/** For sign-in and the prototype hub. */
export const listOffices = async () => (await officeRepository.list()).map(({ id, designation, scope }) => ({ id, designation, scope }));

/** Who holds each role in the State-level office. */
export async function listPeople() {
  const office = await officeRepository.findOrDefault("cs");
  return Promise.all(ROLES.map(async (role) => {
    const { who, designation } = await personFor(role, office);
    return { role, name: who, designation };
  }));
}
