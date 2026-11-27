import { route } from "@/server/http/route";
import { changeActionPoint } from "@/server/services/actionPointService";
import { actionPointChange } from "@/server/validation/schemas";

export const PATCH = route({ roles: ["chair", "section", "dept"], body: actionPointChange }, ({ params, body, ctx }) => changeActionPoint(params.id, body, ctx));
