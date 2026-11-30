import { route } from "@/server/http/route";
import { suggestActionPlan } from "@/server/services/aiService";
import { planSuggest } from "@/server/validation/schemas";

export const maxDuration = 60;
export const POST = route({ roles: ["section"], body: planSuggest }, ({ body, ctx }) => suggestActionPlan(body.existing, ctx));
