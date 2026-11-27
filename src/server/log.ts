import "server-only";

type Fields = Record<string, string | number | boolean | undefined>;

/** One JSON line per event, for any log collector. Never pass records, passwords, request bodies or keys. */
function write(level: "info" | "warn" | "error", event: string, fields: Fields) {
  console[level](JSON.stringify({ at: new Date().toISOString(), level, event, env: process.env.APP_ENV, release: process.env.APP_RELEASE, ...fields }));
}
export const log = {
  info: (event: string, fields: Fields = {}) => write("info", event, fields),
  warn: (event: string, fields: Fields = {}) => write("warn", event, fields),
  error: (event: string, fields: Fields = {}) => write("error", event, fields),
};
export const causeOf = (e: unknown) => (e instanceof Error ? (e.stack ?? e.message) : String(e));
