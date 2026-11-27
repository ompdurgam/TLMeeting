import { route } from "@/server/http/route";
import { sendForApproval } from "@/server/services/meetingService";
import { draftSave } from "@/server/validation/schemas";

export const POST = route({ roles: ["section"], body: draftSave }, ({ body, ctx }) => sendForApproval(body, ctx));
