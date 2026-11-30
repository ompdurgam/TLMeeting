import { route } from "@/server/http/route";
import { designationRepository } from "@/server/repositories/designationRepository";

/** For the designation fields: anyone signed in may read the list. */
export const GET = route({}, () => designationRepository.list());
