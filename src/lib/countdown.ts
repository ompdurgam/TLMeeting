import { dayNumber, to24Hour } from "./dates";

const minutesOf = (time: string) => {
  const [h, m] = to24Hour(time).split(":").map(Number);
  return h * 60 + m;
};
/** "4 days 2 hrs" between two moments, or null when it has passed. Times are "09:00 AM". */
export function timeUntil(from: { date: string; time: string }, to: { date: string; time: string }): string | null {
  const minutes = (dayNumber(to.date) - dayNumber(from.date)) * 1440 + minutesOf(to.time) - minutesOf(from.time);
  if (minutes <= 0) return null;
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (!days && !hours) return `${minutes} min`;
  return [days && `${days} ${days === 1 ? "day" : "days"}`, hours && `${hours} ${hours === 1 ? "hr" : "hrs"}`].filter(Boolean).join(" ");
}
