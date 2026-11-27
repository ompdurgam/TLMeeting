import { route } from "@/server/http/route";
import { sendReminder } from "@/server/services/messageService";
import { remind } from "@/server/validation/schemas";

export const POST = route({ roles: ["chair", "section"], body: remind }, ({ body, ctx }) => sendReminder(body, ctx));
