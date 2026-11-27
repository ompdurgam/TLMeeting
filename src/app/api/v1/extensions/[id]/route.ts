import { route } from "@/server/http/route";
import { decideExtension } from "@/server/services/extensionService";
import { extensionDecision } from "@/server/validation/schemas";

export const PATCH = route({ roles: ["chair"], body: extensionDecision }, ({ params, body, ctx }) => decideExtension(params.id, body, ctx));
