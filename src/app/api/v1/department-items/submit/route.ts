import { route } from "@/server/http/route";
import { submit } from "@/server/services/departmentService";
import { submitUpdates } from "@/server/validation/schemas";

export const POST = route({ roles: ["dept"], body: submitUpdates }, ({ body, ctx }) => submit(body, ctx));
