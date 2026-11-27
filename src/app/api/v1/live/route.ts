import { route } from "@/server/http/route";
import { getLive, setLive } from "@/server/services/meetingService";
import { liveChange } from "@/server/validation/schemas";

export const GET = route({}, ({ ctx }) => getLive(ctx));
export const PATCH = route({ roles: ["chair", "section"], body: liveChange }, async ({ body, ctx }) => void (await setLive(body, ctx)));
