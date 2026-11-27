import { route } from "@/server/http/route";
import { saveAiSettings } from "@/server/services/adminService";
import { aiSettings } from "@/server/validation/schemas";

export const PUT = route({ roles: ["admin"], body: aiSettings }, ({ body, ctx }) => saveAiSettings(body, ctx));
