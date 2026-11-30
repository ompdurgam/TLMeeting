import { route } from "@/server/http/route";
import { ValidationError } from "@/server/http/errors";
import { listHolidays } from "@/server/services/holidayService";

export const GET = route({}, ({ req }) => {
  const year = Number(req.nextUrl.searchParams.get("year") ?? new Date().getFullYear());
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new ValidationError("Give a year between 2000 and 2100.");
  return listHolidays(year);
});
