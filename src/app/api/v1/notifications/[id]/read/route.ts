import { route } from "@/server/http/route";
import { markNotificationsRead } from "@/server/services/messageService";

export const POST = route({}, ({ params, ctx }) => markNotificationsRead(ctx, Number(params.id) || -1));
