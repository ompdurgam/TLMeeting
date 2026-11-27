import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import type { Role } from "@/types/domain";
import { causeOf, log } from "@/server/log";
import { apiContext, type Context } from "./context";
import { AppError, ConflictError, ForbiddenError, toAppError, ValidationError } from "./errors";

type Args<B> = { req: NextRequest; params: Record<string, string>; body: B };
type Handler = (req: NextRequest, context: { params: Promise<Record<string, string>> }) => Promise<Response>;

/** Changes are only accepted from the portal's own pages. */
function checkOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== req.headers.get("host")) throw new ForbiddenError("This request did not come from the portal.");
}

async function readBody<B extends z.ZodType>(req: NextRequest, schema: B | undefined): Promise<z.infer<B>> {
  if (!schema) return undefined as z.infer<B>;
  const parsed = schema.safeParse(await req.json().catch(() => undefined));
  if (!parsed.success)
    throw new ValidationError(
      "Some details are missing or not valid.",
      parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
    );
  return parsed.data;
}

// Files are up to 9 MB and recordings about 7 MB as text
const MAX_BODY = 10 * 1024 * 1024;
const SLOW_MS = 3000;
/** The proxy limits this too; here nothing large is read into memory even without one. */
function checkSize(req: NextRequest) {
  const size = req.headers.get("content-length");
  // A body sent in pieces has no stated size, and browsers never send the portal one
  if (req.headers.has("transfer-encoding") || Number(size ?? 0) > MAX_BODY) throw new AppError(413, "TOO_LARGE", "This is too large to send.");
}

/** One shape for every reply. Success is { data }. Failure is { error: { code, message, details, requestId } }. */
function handle(work: (req: NextRequest, params: Record<string, string>) => Promise<unknown>): Handler {
  return async (req, { params }) => {
    const requestId = randomUUID().slice(0, 8);
    const headers = { "Cache-Control": "no-store", "X-Request-Id": requestId };
    const started = Date.now();
    const about = { requestId, method: req.method, path: req.nextUrl.pathname };
    try {
      if (req.method !== "GET") {
        checkOrigin(req);
        checkSize(req);
      }
      const data = await work(req, await params);
      const ms = Date.now() - started;
      if (req.method !== "GET") log.info("api.change", { ...about, ms });
      else if (ms > SLOW_MS) log.warn("api.slow", { ...about, ms });
      return data instanceof Response ? data : NextResponse.json({ data: data ?? null }, { headers });
    } catch (e) {
      const error = toAppError(e);
      if (error.status >= 500) log.error("api.failed", { ...about, code: error.code, cause: causeOf(e) });
      else if ([401, 403, 413, 423, 429].includes(error.status)) log.warn("api.refused", { ...about, status: error.status, code: error.code });
      return NextResponse.json({ error: { code: error.code, message: error.message, details: error.details, requestId } }, { status: error.status, headers });
    }
  };
}

/** An endpoint for someone signed in: checks origin, role and input first. */
export function route<B extends z.ZodType = z.ZodType<undefined>>(options: { roles?: Role[]; body?: B }, handler: (a: Args<z.infer<B>> & { ctx: Context }) => Promise<unknown>): Handler {
  return handle(async (req, params) => {
    const ctx = await apiContext(req.nextUrl.pathname);
    if (options.roles && !options.roles.includes(ctx.role)) throw new ForbiddenError();
    // Another tab may have switched office: never write into an office this page is not showing
    const shown = req.headers.get("x-portal-office");
    if (req.method !== "GET" && shown && shown !== ctx.office.id) throw new ConflictError("You switched office in another tab. Reload this page and try again.");
    return handler({ req, params, body: await readBody(req, options.body), ctx });
  });
}

/** Sign-in endpoints: they check the session themselves. */
export function publicRoute<B extends z.ZodType = z.ZodType<undefined>>(options: { body?: B }, handler: (a: Args<z.infer<B>>) => Promise<unknown>): Handler {
  return handle(async (req, params) => handler({ req, params, body: await readBody(req, options.body) }));
}
