import { route } from "@/server/http/route";
import { saveLimits } from "@/server/services/adminService";
import { limitsSave } from "@/server/validation/schemas";

export const PUT = route({ roles: ["admin"], body: limitsSave }, ({ body, ctx }) => saveLimits(body.limits, ctx));
