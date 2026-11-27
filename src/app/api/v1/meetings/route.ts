import { route } from "@/server/http/route";
import { publishMeeting } from "@/server/services/meetingService";
import { meetingCreate } from "@/server/validation/schemas";

export const POST = route({ roles: ["section"], body: meetingCreate }, ({ body, ctx }) => publishMeeting(body, ctx));
