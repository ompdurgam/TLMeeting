import { route } from "@/server/http/route";
import { republishAgenda } from "@/server/services/meetingService";

export const POST = route({ roles: ["section"] }, ({ ctx }) => republishAgenda(ctx));
