import { route } from "@/server/http/route";
import { resetOffice } from "@/server/services/demoService";

export const POST = route({}, ({ ctx }) => resetOffice(ctx));
