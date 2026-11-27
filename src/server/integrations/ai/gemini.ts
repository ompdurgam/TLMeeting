import "server-only";
import { env } from "@/config/env";
import { noAnswer, post } from "./http";
import type { AiProvider } from "./types";

type Reply = { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[]; promptFeedback?: { blockReason?: string } };

/** Google Gemini. */
export function gemini(): AiProvider {
  const e = env();
  const base = e.NODE_ENV !== "production" && e.AI_TEST_URL ? e.AI_TEST_URL : "https://generativelanguage.googleapis.com";
  const model = e.AI_MODEL ?? "gemini-3.5-flash-lite";
  return {
    label: e.AI_LABEL ?? "Google Gemini",
    model,
    configured: !!e.GEMINI_API_KEY,
    audio: true,
    async complete({ system, prompt, schema, audio }) {
      const reply = await post<Reply>(
        `${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        { "x-goog-api-key": e.GEMINI_API_KEY! },
        {
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: prompt }, ...(audio ? [{ inlineData: audio }] : [])] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 8192, responseMimeType: "application/json", responseJsonSchema: schema },
        },
        e.AI_TIMEOUT_SECONDS * 1000,
      );
      const c = reply.candidates?.[0];
      if (!c || (c.finishReason && c.finishReason !== "STOP")) noAnswer(reply.promptFeedback?.blockReason ?? c?.finishReason, c?.finishReason === "MAX_TOKENS");
      return (c.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");
    },
  };
}
