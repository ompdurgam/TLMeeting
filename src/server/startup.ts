import "server-only";
import { env, environment } from "@/config/env";
import { settingsRepository } from "@/server/repositories/settingsRepository";
import { causeOf, log } from "./log";

const RETRY_MS = 5000;

/** Why this database must not be used here, or null. The mark is written by npm run db:migrate. */
export async function wrongDatabase(): Promise<string | null> {
  const mark = (await settingsRepository.find<{ name: string }>("environment"))?.name;
  const here = environment();
  if (mark === here || (here === "development" && !mark)) return null;
  return mark ? `This database belongs to ${mark}, and this server is ${here}.` : `This database is not marked for ${here}. Run npm run db:migrate with APP_ENV=${here}.`;
}

/** Checked once before the first request: wrong settings or the wrong database stop the server. */
export async function checkStartup() {
  try {
    env();
  } catch (e) {
    log.error("startup.settings", { cause: e instanceof Error ? e.message : String(e) });
    process.exit(1);
  }
  if (!process.env.APP_ENV && process.env.NODE_ENV === "production") log.warn("startup.environment", { cause: `APP_ENV is not set; using ${environment()}` });
  for (;;) {
    try {
      const problem = await wrongDatabase();
      if (problem) {
        log.error("startup.database", { cause: problem });
        process.exit(1);
      }
      log.info("startup.ready", { environment: environment() });
      return;
    } catch (e) {
      log.error("startup.database", { cause: causeOf(e) });
      // Development opens anyway and shows the error; elsewhere nothing is served until the database is known to be the right one
      if (environment() === "development") return;
      await new Promise((done) => setTimeout(done, RETRY_MS));
    }
  }
}
