import { route } from "@/server/http/route";
import { setUserActive } from "@/server/services/adminService";
import { userPatch } from "@/server/validation/schemas";

export const PATCH = route({ roles: ["admin"], body: userPatch }, ({ params, body, ctx }) => setUserActive(params.parichay, body.active, ctx));
