import { route } from "@/server/http/route";
import { republishAgenda } from "@/server/services/meetingService";
import { agendaUpdate } from "@/server/validation/schemas";

export const POST = route({ roles: ["section"], body: agendaUpdate }, ({ body, ctx }) => republishAgenda(body, ctx));
