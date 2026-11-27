import { route } from "@/server/http/route";
import { loadPortal } from "@/server/services/portalService";

export const GET = route({}, ({ ctx }) => loadPortal(ctx));
