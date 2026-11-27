import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, dayNumber, daysBetween, nextWeekday, to12Hour, to24Hour, toDmy, toIso } from "../src/lib/dates.ts";

test("dates convert both ways", () => {
  assert.equal(toIso("05-12-2026"), "2026-12-05");
  assert.equal(toDmy("2026-12-05"), "05-12-2026");
});
test("days between dates, across months and leap years", () => {
  assert.equal(daysBetween("20-11-2026", "15-11-2026"), -5);
  assert.equal(daysBetween("28-02-2028", "01-03-2028"), 2);
  assert.ok(dayNumber("01-01-2027") > dayNumber("31-12-2026"));
});
test("adding days", () => {
  assert.equal(addDays("30-11-2026", 2), "02-12-2026");
  assert.equal(addDays("01-12-2026", -2), "29-11-2026");
});
test("clock times, including noon and midnight", () => {
  for (const [a, b] of [["00:05", "12:05 AM"], ["11:00", "11:00 AM"], ["12:00", "12:00 PM"], ["16:30", "04:30 PM"]]) {
    assert.equal(to12Hour(a), b);
    assert.equal(to24Hour(b), a);
  }
});
test("weekday deadlines", () => {
  assert.equal(nextWeekday("by Friday", "24-11-2026"), "27-11-2026");
  assert.equal(nextWeekday("before Tuesday", "24-11-2026"), "01-12-2026");
  assert.equal(nextWeekday("by Sunday", "24-11-2026"), "29-11-2026");
  assert.equal(nextWeekday("within seven days", "24-11-2026"), null);
});
