import { publicRoute } from "@/server/http/route";
import { signOut } from "@/server/services/authService";

export const POST = publicRoute({}, () => signOut());
