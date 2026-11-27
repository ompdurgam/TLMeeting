import "server-only";
import { env } from "@/config/env";
import { noAnswer, post } from "./http";
import type { AiProvider } from "./types";

type Reply = { choices?: { message?: { content?: string | null }; finish_reason?: string }[] };

/** Any service with an OpenAI-style chat endpoint: local models (Ollama, LM Studio, vLLM, llama.cpp) and many hosted ones. */
export function openaiCompatible(): AiProvider {
  const e = env();
  return {
    label: e.AI_LABEL ?? "AI service",
    model: e.AI_MODEL ?? "",
    configured: !!(e.AI_BASE_URL && e.AI_MODEL),
    audio: false,
    async complete({ system, prompt, schema }) {
      const reply = await post<Reply>(
        `${e.AI_BASE_URL!.replace(/\/+$/, "")}/chat/completions`,
        e.AI_API_KEY ? { Authorization: `Bearer ${e.AI_API_KEY}` } : {},
        {
          model: e.AI_MODEL,
          temperature: 0.2,
          ...(e.AI_REASONING_EFFORT ? { reasoning_effort: e.AI_REASONING_EFFORT } : {}),
          messages: [
            // Not every local model enforces the schema, so it is also spelled out
            { role: "system", content: `${system}\nReply only with JSON that follows this JSON Schema:\n${JSON.stringify(schema)}` },
            { role: "user", content: prompt },
          ],
          response_format: { type: "json_schema", json_schema: { name: "reply", schema, strict: true } },
        },
        e.AI_TIMEOUT_SECONDS * 1000,
      );
      const c = reply.choices?.[0];
      if (!c?.message?.content || c.finish_reason === "length") noAnswer(c?.finish_reason, c?.finish_reason === "length");
      return c.message.content;
    },
  };
}
