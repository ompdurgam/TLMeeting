import { route } from "@/server/http/route";
import { editDepartment } from "@/server/services/userService";
import { departmentEdit } from "@/server/validation/schemas";

export const PUT = route({ roles: ["admin", "section"], body: departmentEdit }, ({ params, body, ctx }) => editDepartment(params.id, body, ctx));
