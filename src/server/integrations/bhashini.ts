import "server-only";
import { env } from "@/config/env";

/**
 * Bhashini (MeitY) English → Hindi translation. Runs on the server only, so the keys never reach a browser.
 * Set the values in .env.local (see .env.example). Without them every call reports "not configured".
 */
const CONFIG_URL = "https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline";
const TIMEOUT_MS = 12000;
const CACHE_LIMIT = 5000;

export const bhashiniConfigured = () => !!(env().BHASHINI_USER_ID && env().BHASHINI_API_KEY);

type Pipeline = { url: string; header: string; key: string; serviceId: string; at: number };
let pipeline: Pipeline | null = null;
const cache = new Map<string, string>();

const language = { sourceLanguage: "en", targetLanguage: "hi" };

/** Only ever send text and keys to Bhashini's own hosts. */
const trusted = (url: string) => {
  const u = new URL(url);
  return u.protocol === "https:" && /(^|\.)(bhashini\.gov\.in|ulcacontrib\.org)$/.test(u.hostname);
};

async function post(url: string, headers: Record<string, string>, body: unknown) {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
    redirect: "error",
  });
  if (!r.ok) throw new Error(`Bhashini answered ${r.status}`);
  return r.json();
}

async function getPipeline(): Promise<Pipeline> {
  if (pipeline && Date.now() - pipeline.at < 3600_000) return pipeline;
  const d = await post(
    CONFIG_URL,
    { userID: env().BHASHINI_USER_ID!, ulcaApiKey: env().BHASHINI_API_KEY! },
    {
      pipelineTasks: [{ taskType: "translation", config: { language } }],
      pipelineRequestConfig: { pipelineId: env().BHASHINI_PIPELINE_ID || "64392f96daac500b55c543cd" },
    },
  );
  const end = d?.pipelineInferenceAPIEndPoint;
  const serviceId = d?.pipelineResponseConfig?.[0]?.config?.[0]?.serviceId;
  if (!end?.callbackUrl || !end?.inferenceApiKey?.value || !serviceId) throw new Error("Bhashini returned an incomplete configuration");
  if (!trusted(end.callbackUrl)) throw new Error("Bhashini returned an unexpected address");
  pipeline = { url: end.callbackUrl, header: end.inferenceApiKey.name || "Authorization", key: end.inferenceApiKey.value, serviceId, at: Date.now() };
  return pipeline;
}

/** Translates each text, keeping order. Cached texts are not sent again. */
export async function translateToHindi(texts: string[]): Promise<string[]> {
  const todo = [...new Set(texts.filter((t) => !cache.has(t)))];
  if (todo.length) {
    const p = await getPipeline();
    try {
      const d = await post(
        p.url,
        { [p.header]: p.key },
        {
          pipelineTasks: [{ taskType: "translation", config: { language, serviceId: p.serviceId } }],
          inputData: { input: todo.map((source) => ({ source })) },
        },
      );
      const out = d?.pipelineResponse?.[0]?.output;
      if (!Array.isArray(out) || out.length !== todo.length) throw new Error("Bhashini returned an unexpected result");
      todo.forEach((t, i) => {
        if (typeof out[i]?.target === "string" && out[i].target.trim()) cache.set(t, out[i].target.trim());
      });
      while (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value!);
    } catch (e) {
      pipeline = null; // the key may have expired; ask for a new one next time
      throw e;
    }
  }
  return texts.map((t) => cache.get(t) ?? t);
}
