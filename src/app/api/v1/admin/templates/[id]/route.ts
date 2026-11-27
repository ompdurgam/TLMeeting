import { route } from "@/server/http/route";
import { saveTemplate } from "@/server/services/adminService";
import { templateSave } from "@/server/validation/schemas";

export const PUT = route({ roles: ["admin"], body: templateSave }, ({ params, body, ctx }) => saveTemplate(params.id, body.body, ctx));
