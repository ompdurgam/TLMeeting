import { route } from "@/server/http/route";
import { answerQuestion } from "@/server/services/askService";
import { ask } from "@/server/validation/schemas";

export const POST = route({ roles: ["chair", "section"], body: ask }, ({ body, ctx }) => answerQuestion(body.question, ctx));
