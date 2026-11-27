import { route } from "@/server/http/route";
import { addReviewComment } from "@/server/services/meetingService";
import { comment } from "@/server/validation/schemas";

export const POST = route({ roles: ["chair", "section"], body: comment }, ({ body, ctx }) => addReviewComment(body.text, ctx));
