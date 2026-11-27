import { route } from "@/server/http/route";
import { requestExtension } from "@/server/services/extensionService";
import { extensionCreate } from "@/server/validation/schemas";

export const POST = route({ roles: ["chair", "section", "dept"], body: extensionCreate }, ({ body, ctx }) => requestExtension(body, ctx));
