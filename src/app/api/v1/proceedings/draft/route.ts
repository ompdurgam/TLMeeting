import { route } from "@/server/http/route";
import { saveDraft } from "@/server/services/meetingService";
import { draftSave } from "@/server/validation/schemas";

export const PUT = route({ roles: ["section"], body: draftSave }, ({ body, ctx }) => saveDraft(body, ctx));
