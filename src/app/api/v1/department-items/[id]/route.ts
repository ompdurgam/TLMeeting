import { route } from "@/server/http/route";
import { saveItem } from "@/server/services/departmentService";
import { itemSave } from "@/server/validation/schemas";

export const PUT = route({ roles: ["dept"], body: itemSave }, ({ params, body, ctx }) => saveItem(params.id, body, ctx));
