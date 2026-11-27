import { publicRoute } from "@/server/http/route";
import { chooseWorkplace } from "@/server/services/authService";
import { workplaceChoice } from "@/server/validation/schemas";

export const POST = publicRoute({ body: workplaceChoice }, ({ body }) => chooseWorkplace(body.id));
