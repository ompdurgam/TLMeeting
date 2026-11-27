import { route } from "@/server/http/route";
import { createUser } from "@/server/services/userService";
import { userCreate } from "@/server/validation/schemas";

export const POST = route({ roles: ["admin"], body: userCreate }, ({ body, ctx }) => createUser(body, ctx));
