import { route } from "@/server/http/route";
import { stepProceedings } from "@/server/services/meetingService";
import { proceedingsStep } from "@/server/validation/schemas";

export const POST = route({ roles: ["chair"], body: proceedingsStep }, ({ body, ctx }) => stepProceedings(body, ctx));
