import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { checkStartup } = await import("@/server/startup");
    await checkStartup();
  }
}

/** Pages that fail to render. The digest is the reference shown on the error screen. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { causeOf, log } = await import("@/server/log");
    log.error("page.failed", { digest: (error as { digest?: string }).digest, method: request.method, path: request.path.split("?")[0], route: context.routePath, cause: causeOf(error) });
  }
};
