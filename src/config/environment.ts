/** Which installation this is. One codebase runs in all three; only the settings differ. */
export const ENVIRONMENTS = ["development", "uat", "production"] as const;
export type Environment = (typeof ENVIRONMENTS)[number];

type Checked = { DB_NAME: string; DB_USER: string; DB_PASSWORD: string; APP_URL: string; DEMO_MODE: string; SAMPLE_DATE: string; ALLOW_DEMO_RESET?: string; AI_TEST_URL?: string };

/** An https address with nothing else said is treated as real use, so a forgotten setting is never the unsafe one. */
export const environmentOf = (appEnv: Environment | undefined, appUrl: string): Environment => appEnv ?? (appUrl.startsWith("https://") ? "production" : "development");

/** Settings that must never reach production. Each entry is a message for whoever is installing it. */
export function productionProblems(s: Checked): string[] {
  const on = (v: string | undefined) => v === "true";
  return [
    on(s.DEMO_MODE) && "DEMO_MODE must be false: it removes sign-in",
    on(s.SAMPLE_DATE) && "SAMPLE_DATE must be false: it freezes the date",
    on(s.ALLOW_DEMO_RESET) && "ALLOW_DEMO_RESET must be false: it deletes records",
    s.AI_TEST_URL && "AI_TEST_URL must be empty",
    !s.APP_URL.startsWith("https://") && "APP_URL must start with https://",
    s.DB_USER === "root" && "DB_USER must not be root",
    s.DB_PASSWORD.length < 12 && "DB_PASSWORD must have at least 12 characters",
    /(^|_)(uat|test|dev|demo|sample)(_|$)/i.test(s.DB_NAME) && "DB_NAME is named for another environment",
  ].filter((x): x is string => !!x);
}
