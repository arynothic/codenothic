import { expect, it } from "vitest";
import { activityCalendar, activityDateKey, lastSevenDays } from "@/features/users/activity";

const now = new Date("2024-01-03T23:30:00Z");
const entries = [
  { day: new Date("2023-12-31"), submissions: 1 },
  { day: new Date("2024-01-01"), submissions: 5 },
  { day: new Date("2024-01-03"), submissions: 8 },
  { day: new Date("2024-01-04"), submissions: 10 },
];

it("aligns weeks to Monday UTC and excludes future days from activity totals", () => {
  const calendar = activityCalendar(entries, now, 4);
  expect(calendar.cells).toHaveLength(28);
  expect(calendar.cells[0].key).toBe("2023-12-11");
  expect(calendar.cells[calendar.todayIndex]).toMatchObject({ key: "2024-01-03", count: 8, level: 4, future: false });
  expect(calendar.cells[calendar.todayIndex + 1]).toMatchObject({ key: "2024-01-04", count: 0, future: true });
  expect(calendar.submissions).toBe(14);
  expect(calendar.activeDays).toBe(3);
});

it("returns seven consecutive days ending today and adds zeroes for dates without submissions", () => {
  const days = lastSevenDays(entries, now);
  expect(days.map(({ day }) => activityDateKey(day))).toEqual(["2023-12-28", "2023-12-29", "2023-12-30", "2023-12-31", "2024-01-01", "2024-01-02", "2024-01-03"]);
  expect(days.map(({ value }) => value)).toEqual([0, 0, 0, 1, 5, 0, 8]);
});
