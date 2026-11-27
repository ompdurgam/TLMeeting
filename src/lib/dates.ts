/** Dates are shown as DD-MM-YYYY and stored as YYYY-MM-DD. */
const flip = (d: string) => d.split("-").reverse().join("-");
export const toIso = flip;
export const toDmy = flip;

/** Days since 1970, for comparing DD-MM-YYYY dates. */
export const dayNumber = (dmy: string) => Date.parse(`${flip(dmy)}T00:00:00Z`) / 86_400_000;
export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);
export const addDays = (dmy: string, days: number) => flip(new Date((dayNumber(dmy) + days) * 86_400_000).toISOString().slice(0, 10));

/** "14:30" to "02:30 PM" */
export const to12Hour = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
/** "02:30 PM" to "14:30" */
export const to24Hour = (t: string) => {
  const [h, m] = t.slice(0, 5).split(":").map(Number);
  return `${String((h % 12) + (t.endsWith("PM") ? 12 : 0)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

/** Time now in India, as "04:20 PM" */
export const clockTime = () => new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).toUpperCase();

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
/** "by Friday" said on DD-MM-YYYY, as the date of the next Friday. Null when no weekday is named. */
export const nextWeekday = (spoken: string, from: string): string | null => {
  const day = WEEKDAYS.findIndex((d) => spoken.toLowerCase().split(/[^a-z]+/).includes(d));
  if (day < 0) return null;
  const today = (dayNumber(from) + 4) % 7; // 1 January 1970 was a Thursday
  return addDays(from, (day - today + 7) % 7 || 7);
};
