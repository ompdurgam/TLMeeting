import { route } from "@/server/http/route";
import { bulkChange } from "@/server/services/actionPointService";
import { bulkChange as schema } from "@/server/validation/schemas";

export const POST = route({ roles: ["chair", "section"], body: schema }, ({ body, ctx }) => bulkChange(body, ctx));
