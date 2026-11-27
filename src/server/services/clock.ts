import "server-only";
import { clockTime } from "@/lib/dates";
import { demoMode, env } from "@/config/env";
import { settingsRepository } from "@/server/repositories/settingsRepository";

const inIndia = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", ...options }).format(new Date());

/** Today in India. Demo mode, or SAMPLE_DATE, uses the fixed day the sample records are built around. */
export async function today(): Promise<{ date: string; weekday: string }> {
  if (demoMode() || env().SAMPLE_DATE === "true") return settingsRepository.get("today");
  return { date: inIndia({ day: "2-digit", month: "2-digit", year: "numeric" }).replaceAll("/", "-"), weekday: inIndia({ weekday: "long" }) };
}
export const timestamp = async () => `${(await today()).date}, ${clockTime()}`;
export const sampleDate = () => demoMode() || env().SAMPLE_DATE === "true";
