import { route } from "@/server/http/route";
import { lookupParticipantUser } from "@/server/services/userService";

export const GET = route({ roles: ["admin", "section"] }, ({ req }) => {
  const sp = req.nextUrl.searchParams;
  return lookupParticipantUser(sp.get("email") ?? undefined, sp.get("mobile") ?? undefined);
});
