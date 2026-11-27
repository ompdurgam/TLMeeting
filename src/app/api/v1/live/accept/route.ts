import { route } from "@/server/http/route";
import { acceptDetection } from "@/server/services/liveService";
import { liveAccept } from "@/server/validation/schemas";

export const POST = route({ roles: ["chair", "section"], body: liveAccept }, ({ body, ctx }) => acceptDetection(body, ctx));
