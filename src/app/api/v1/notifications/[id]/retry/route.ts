import { route } from "@/server/http/route";
import { retryNotification } from "@/server/services/messageService";

export const POST = route({ roles: ["chair", "section"] }, ({ params, ctx }) => retryNotification(Number(params.id), ctx));
