import { route } from "@/server/http/route";
import { draftProceedings } from "@/server/services/aiService";

export const maxDuration = 60;
export const POST = route({ roles: ["section"] }, ({ ctx }) => draftProceedings(ctx));
