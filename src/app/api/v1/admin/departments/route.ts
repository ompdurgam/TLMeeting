import { route } from "@/server/http/route";
import { addDepartment } from "@/server/services/userService";
import { departmentEdit } from "@/server/validation/schemas";

export const POST = route({ roles: ["admin", "section"], body: departmentEdit }, ({ body, ctx }) => addDepartment(body, ctx));
