import { publicRoute } from "@/server/http/route";
import { changePassword } from "@/server/services/authService";
import { passwordChange } from "@/server/validation/schemas";

export const POST = publicRoute({ body: passwordChange }, ({ body }) => changePassword(body.current, body.next));
