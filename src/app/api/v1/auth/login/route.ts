import { publicRoute } from "@/server/http/route";
import { signIn } from "@/server/services/authService";
import { credentials } from "@/server/validation/schemas";

export const POST = publicRoute({ body: credentials }, ({ body }) => signIn(body.id, body.password));
