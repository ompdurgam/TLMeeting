import { route } from "@/server/http/route";
import { refreshInsights } from "@/server/services/aiService";

export const maxDuration = 60;
export const POST = route({ roles: ["chair", "section"] }, ({ ctx }) => refreshInsights(ctx));
