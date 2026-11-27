import { route } from "@/server/http/route";
import { startMeeting } from "@/server/services/sessionService";
import { liveStart } from "@/server/validation/schemas";

export const POST = route({ roles: ["chair", "section"], body: liveStart }, ({ body, ctx }) => startMeeting(body.no, body.confirmed, ctx));
