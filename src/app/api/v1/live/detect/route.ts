import { route } from "@/server/http/route";
import { detectLive } from "@/server/services/aiService";
import { liveDetect } from "@/server/validation/schemas";

export const maxDuration = 60;
export const POST = route({ roles: ["chair", "section"], body: liveDetect }, ({ body, ctx }) => detectLive(body.upTo, ctx));
