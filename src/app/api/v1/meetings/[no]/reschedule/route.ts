import { ValidationError } from "@/server/http/errors";
import { route } from "@/server/http/route";
import { rescheduleMeeting } from "@/server/services/meetingService";
import { meetingReschedule } from "@/server/validation/schemas";

export const POST = route({ roles: ["chair", "section"], body: meetingReschedule }, async ({ body, ctx, params }) => {
  const no = Number(params.no);
  if (!Number.isInteger(no) || no <= 0) throw new ValidationError("Invalid meeting number.");
  return rescheduleMeeting(no, body, ctx);
});
