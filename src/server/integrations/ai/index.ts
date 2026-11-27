import "server-only";
import { z } from "zod";
import { env } from "@/config/env";
import { log } from "@/server/log";
import { AppError, UnavailableError } from "@/server/http/errors";
import { gemini } from "./gemini";
import { openaiCompatible } from "./openaiCompatible";
import type { AiProvider, AiRequest } from "./types";

/** Every AI service the portal can use. AI_PROVIDER picks one; nothing else in the portal knows which. */
const providers: Record<ReturnType<typeof env>["AI_PROVIDER"], () => AiProvider> = {
  gemini,
  "openai-compatible": openaiCompatible,
};
export const aiProvider = () => providers[env().AI_PROVIDER]();

const PER_MINUTE = 40;
// Simple per-process limit, so a loop cannot run up a bill. Set a budget with the provider as well.
const calls: number[] = [];
function takeTurn() {
  const now = Date.now();
  while (calls.length && now - calls[0] > 60_000) calls.shift();
  if (calls.length >= PER_MINUTE) throw new AppError(429, "TOO_MANY_REQUESTS", "Too many AI requests. Try again in a minute.");
  calls.push(now);
}

/** Phone numbers and email addresses never leave the portal. */
const withoutContacts = (text: string) => text.replace(/[\w.+-]+@[\w.[\]-]+/g, "[email]").replace(/(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g, "[phone]");

/** JSON from a reply, allowing for a model that wraps it in a code block. */
function readJson(text: string): unknown {
  const inner = /^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/.exec(text)?.[1] ?? text;
  try {
    return JSON.parse(inner);
  } catch {
    return undefined;
  }
}

/** List sizes are checked on the reply instead: some services refuse a schema with large limits in it. */
const withoutLimits = (schema: unknown): unknown =>
  JSON.parse(JSON.stringify(schema, (key, value) => (["$schema", "minItems", "maxItems"].includes(key) ? undefined : value)));

/** Asks the AI service and returns a reply that matches `schema`, or throws. */
export async function generate<T>(ask: { system: string; prompt: string; schema: z.ZodType<T>; audio?: AiRequest["audio"] }): Promise<T> {
  const provider = aiProvider();
  if (ask.audio && !provider.audio) throw new UnavailableError("This AI service cannot read recordings. Type the update instead.");
  takeTurn();
  const schema = withoutLimits(z.toJSONSchema(ask.schema)) as Record<string, unknown>;
  const parsed = ask.schema.safeParse(readJson(await provider.complete({ system: ask.system, prompt: withoutContacts(ask.prompt), schema, audio: ask.audio })));
  if (!parsed.success) {
    log.error("ai.bad_shape");
    throw new UnavailableError("The AI reply could not be read. Try again.");
  }
  return parsed.data;
}
