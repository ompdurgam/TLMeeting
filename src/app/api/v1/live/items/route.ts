import { route } from "@/server/http/route";
import { addItem } from "@/server/services/liveService";
import { liveItem } from "@/server/validation/schemas";

export const POST = route({ roles: ["chair", "section"], body: liveItem }, ({ body, ctx }) => addItem(body, ctx));
