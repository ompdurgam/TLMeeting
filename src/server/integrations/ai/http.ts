import "server-only";
import { log } from "@/server/log";
import { AppError, UnavailableError } from "@/server/http/errors";

const FAILED = "The AI service is not available. Try again in a moment.";

/** One POST to an AI service, with the timeout, retry and error messages every provider shares. */
export async function post<T>(url: string, headers: Record<string, string>, body: unknown, timeoutMs: number): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    let r: Response;
    try {
      r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs), cache: "no-store", redirect: "error" });
    } catch (e) {
      log.error("ai.no_reply", { cause: e instanceof Error ? e.name : "" });
      throw new UnavailableError(FAILED);
    }
    if (r.ok) {
      const json = (await r.json().catch(() => null)) as T | null;
      if (!json) throw new UnavailableError("The AI reply could not be read. Try again.");
      return json;
    }
    // The reason is for the server log; it describes the request, not the records or the key
    const reason = ((await r.json().catch(() => null)) as { error?: { message?: string } } | null)?.error?.message ?? "";
    log.error("ai.refused", { status: r.status, cause: reason.slice(0, 300) });
    if (r.status >= 500 && attempt < 2) {
      await new Promise((done) => setTimeout(done, 1000));
      continue;
    }
    if (r.status === 429) throw new AppError(429, "TOO_MANY_REQUESTS", "The AI quota is used up for now. Try again later.");
    if (r.status < 500) throw new UnavailableError("The AI service refused the request. Ask the administrator to check the AI key and model.");
    throw new UnavailableError(FAILED);
  }
}

/** For a reply that arrived but is not an answer. */
export function noAnswer(reason: string | undefined, tooLong: boolean): never {
  log.error("ai.no_answer", { cause: reason ?? "empty reply" });
  throw new UnavailableError(tooLong ? "The AI reply was too long. Try a narrower request." : "The AI service did not answer this request.");
}
