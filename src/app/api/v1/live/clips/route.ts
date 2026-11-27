import { route } from "@/server/http/route";
import { addClip } from "@/server/services/liveService";
import { liveClip } from "@/server/validation/schemas";

export const maxDuration = 60;
export const POST = route({ roles: ["chair", "section"], body: liveClip }, ({ body, ctx }) => addClip(body, ctx));
