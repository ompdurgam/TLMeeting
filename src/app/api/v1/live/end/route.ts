import { route } from "@/server/http/route";
import { endMeeting } from "@/server/services/sessionService";

export const POST = route({ roles: ["chair", "section"] }, ({ ctx }) => endMeeting(ctx));
