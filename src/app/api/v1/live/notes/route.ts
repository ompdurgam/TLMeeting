import { route } from "@/server/http/route";
import { addLiveNote } from "@/server/services/meetingService";
import { liveNote } from "@/server/validation/schemas";

export const POST = route({ roles: ["chair", "section"], body: liveNote }, ({ body, ctx }) => addLiveNote(body, ctx));
