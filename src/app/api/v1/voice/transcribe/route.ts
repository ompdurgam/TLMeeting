import { route } from "@/server/http/route";
import { transcribeVoice } from "@/server/services/aiService";
import { voiceClip } from "@/server/validation/schemas";

export const maxDuration = 60;
export const POST = route({ roles: ["dept"], body: voiceClip }, ({ body }) => transcribeVoice(body));
