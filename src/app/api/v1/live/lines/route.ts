import { route } from "@/server/http/route";
import { addLine } from "@/server/services/liveService";
import { liveLine } from "@/server/validation/schemas";

export const POST = route({ roles: ["chair", "section"], body: liveLine }, ({ body, ctx }) => addLine(body, ctx));
