import { route } from "@/server/http/route";
import { loadAdmin } from "@/server/services/adminService";

export const GET = route({ roles: ["admin"] }, ({ ctx }) => loadAdmin(ctx));
