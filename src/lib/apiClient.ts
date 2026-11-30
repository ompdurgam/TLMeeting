/** Calls the portal's own API. Every failure arrives as an ApiError with a message that can be shown. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

let office = "";
/** The office this page is showing. Sent with every change so another tab cannot redirect it. */
export const setApiOffice = (id: string) => {
  office = id;
};

const TIMEOUT_MS = 20_000;
// A local AI model can take minutes; the server decides when to give up (AI_TIMEOUT_SECONDS)
const AI_TIMEOUT_MS = 310_000;
const AI_PATHS = /^\/(ask|proceedings\/(generate|suggest)|insights\/refresh|live\/detect|voice\/)/;

async function readReply<T>(response: Response, failure: string): Promise<T> {
  const reply = (await response.json().catch(() => null)) as { data?: T; error?: { code: string; message: string; requestId?: string } } | null;
  if (!response.ok || !reply) throw new ApiError(response.status, reply?.error?.code ?? "UNKNOWN", reply?.error?.message ?? failure, reply?.error?.requestId);
  return reply.data as T;
}

export async function api<T = unknown>(method: "GET" | "POST" | "PUT" | "PATCH", path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(office ? { "x-portal-office": office } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(AI_PATHS.test(path) ? AI_TIMEOUT_MS : TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Could not reach the portal. Check your connection and try again.");
  }
  // Signed out, here or by an administrator: back to sign-in
  if (response.status === 401 && typeof window !== "undefined" && window.location.pathname !== "/login") window.location.assign("/login?state=expired");
  return readReply<T>(response, "Something went wrong. Try again.");
}

/** Sends one file. */
export async function upload<T = unknown>(path: string, file: File): Promise<T> {
  const form = new FormData();
  form.append("file", file);
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, { method: "POST", body: form, headers: office ? { "x-portal-office": office } : {}, signal: AbortSignal.timeout(AI_TIMEOUT_MS) });
  } catch {
    throw new ApiError(0, "NETWORK", "The file could not be sent. Check your connection and try again.");
  }
  return readReply<T>(response, "The file could not be sent. Try again.");
}

export const errorMessage = (e: unknown) => (e instanceof ApiError ? `${e.message}${e.status >= 500 && e.requestId ? ` (Ref ${e.requestId})` : ""}` : "Something went wrong. Try again.");
