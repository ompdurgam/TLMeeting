import { route } from "@/server/http/route";
import { markNotificationsRead } from "@/server/services/messageService";

export const POST = route({}, ({ ctx }) => markNotificationsRead(ctx));
