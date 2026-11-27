import { route } from "@/server/http/route";
import { resetPassword } from "@/server/services/userService";

export const POST = route({ roles: ["admin"] }, ({ params, ctx }) => resetPassword(decodeURIComponent(params.parichay), ctx));
