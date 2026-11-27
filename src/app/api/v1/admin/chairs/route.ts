import { route } from "@/server/http/route";
import { authoriseChair } from "@/server/services/adminService";
import { chairAuthorise } from "@/server/validation/schemas";

export const POST = route({ roles: ["admin"], body: chairAuthorise }, ({ body, ctx }) => authoriseChair(body, ctx));
