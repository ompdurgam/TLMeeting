import "server-only";
import { z } from "zod";
import type { Role } from "@/types/domain";
import { environmentOf, ENVIRONMENTS, productionProblems } from "./environment";

/** Every setting the server reads, checked once. Values live in .env.local (see .env.example), never in code. */
const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  /** Which installation this is. The same build runs in all of them. */
  APP_ENV: z.enum(ENVIRONMENTS).optional(),
  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_NAME: z.string().regex(/^\w+$/),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().default(""),
  DB_POOL_SIZE: z.coerce.number().int().min(1).max(100).default(10),
  /** The address people use. https turns on secure cookies. */
  APP_URL: z.string().url().default("http://localhost:3000"),
  /** "true" only behind a reverse proxy that sets X-Forwarded-For itself */
  TRUST_PROXY: z.enum(["true", "false"]).default("false"),
  SESSION_IDLE_MINUTES: z.coerce.number().int().min(5).max(480).default(30),
  SESSION_MAX_HOURS: z.coerce.number().int().min(1).max(24).default(12),
  LOGIN_MAX_ATTEMPTS: z.coerce.number().int().min(3).max(20).default(5),
  LOGIN_LOCK_MINUTES: z.coerce.number().int().min(1).max(1440).default(30),
  /** "true" keeps the fixed day the sample records are built around, for acceptance tests with samples */
  SAMPLE_DATE: z.enum(["true", "false"]).default("false"),
  /** No sign-in: anyone can open any role. For showing the portal with sample data only. */
  DEMO_MODE: z.enum(["true", "false"]).default("false"),
  UPLOAD_DIR: z.string().min(1).default(".uploads"),
  // Next.js cuts request bodies that pass through middleware at 10 MB
  UPLOAD_MAX_MB: z.coerce.number().min(1).max(9).default(8),
  ALLOW_DEMO_RESET: z.enum(["true", "false"]).optional(),
  AI_PROVIDER: z.enum(["gemini", "openai-compatible"]).default("gemini"),
  AI_MODEL: z.string().regex(/^[\w.:/-]+$/).optional(),
  AI_LABEL: z.string().max(40).optional(),
  /** openai-compatible only: "none" stops a thinking model from thinking, which is much faster */
  AI_REASONING_EFFORT: z.enum(["none", "low", "medium", "high"]).optional(),
  AI_TIMEOUT_SECONDS: z.coerce.number().int().min(5).max(300).default(45),
  GEMINI_API_KEY: z.string().optional(),
  AI_BASE_URL: z.string().url().optional(),
  AI_API_KEY: z.string().optional(),
  /** Automated tests only: a stand-in for Google. Ignored in production. */
  AI_TEST_URL: z.string().url().optional(),
  BHASHINI_USER_ID: z.string().optional(),
  BHASHINI_API_KEY: z.string().optional(),
  BHASHINI_PIPELINE_ID: z.string().optional(),
});
type Env = z.infer<typeof schema>;

let cached: Env | undefined;
/** Read on first use, so building the app does not need a database. */
export function env(): Env {
  if (cached) return cached;
  // "KEY=" in a .env file means "not set"
  const result = schema.safeParse(Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== "")));
  if (!result.success) throw new Error(`Settings missing or not valid: ${result.error.issues.map((i) => i.path.join(".")).join(", ")}. Check .env.local against .env.example.`);
  if (environmentOf(result.data.APP_ENV, result.data.APP_URL) === "production") {
    const problems = productionProblems(result.data);
    if (problems.length) throw new Error(`Not safe for production: ${problems.join("; ")}.`);
  }
  return (cached = result.data);
}

export const environment = () => environmentOf(env().APP_ENV, env().APP_URL);
export const demoMode = () => env().DEMO_MODE === "true";
/** Putting the samples back deletes records: outside demo mode only an administrator may. */
export const demoResetAllowed = (role: Role) => demoMode() || (role === "admin" && env().ALLOW_DEMO_RESET === "true");
