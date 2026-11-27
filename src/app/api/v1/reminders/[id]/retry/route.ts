import { route } from "@/server/http/route";
import { retryReminder } from "@/server/services/messageService";

export const POST = route({ roles: ["section"] }, ({ params, ctx }) => retryReminder(Number(params.id), ctx));
