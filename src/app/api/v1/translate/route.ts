import { log } from "@/server/log";
import { AppError, UnavailableError } from "@/server/http/errors";
import { route } from "@/server/http/route";
import { bhashiniConfigured, translateToHindi } from "@/server/integrations/bhashini";
import { translateTexts } from "@/server/validation/schemas";

const PER_MINUTE = 60;
// Simple per-process limit. The proxy limits each address as well (deploy/nginx.conf).
let windowStart = 0;
let used = 0;

export const POST = route({ body: translateTexts }, async ({ body }) => {
  if (!bhashiniConfigured()) return { configured: false };
  const now = Date.now();
  if (now - windowStart > 60_000) {
    windowStart = now;
    used = 0;
  }
  if (++used > PER_MINUTE) throw new AppError(429, "TOO_MANY_REQUESTS", "Too many requests. Try again in a minute.");
  try {
    return { texts: await translateToHindi(body.texts) };
  } catch (e) {
    log.error("bhashini.failed", { cause: e instanceof Error ? e.message : "failed" });
    throw new UnavailableError("Translation is not available.", 502);
  }
});
