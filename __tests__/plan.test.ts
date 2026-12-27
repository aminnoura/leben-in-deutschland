import { daysUntil, parseDay, recommendedDailyGoal } from "@/utils/plan";

test("parseDay reads a date in local time", () => {
	const day = parseDay("2026-03-09");
	expect([day.getFullYear(), day.getMonth(), day.getDate()]).toEqual([2026, 2, 9]);
});

test("daysUntil counts calendar days, whatever the time of day", () => {
	const lateEvening = new Date(2026, 2, 9, 23, 59);
	expect(daysUntil("2026-03-09", lateEvening)).toBe(0);
	expect(daysUntil("2026-03-10", lateEvening)).toBe(1);
	expect(daysUntil("2026-03-08", lateEvening)).toBe(-1);
});

test("daysUntil is not thrown off by clock changes", () => {
	expect(daysUntil("2026-04-01", new Date(2026, 2, 25))).toBe(7);
	expect(daysUntil("2026-11-01", new Date(2026, 9, 20))).toBe(12);
});

test("the daily goal covers every question twice and keeps 3 days for mock exams", () => {
	// 310 questions x 2 over 31 - 3 = 28 days is 22.1 a day, rounded up to 25.
	expect(recommendedDailyGoal(310, 31)).toBe(25);
});

test("the daily goal stays between 10 and 100", () => {
	expect(recommendedDailyGoal(5, 200)).toBe(10);
	expect(recommendedDailyGoal(310, 1)).toBe(100);
	expect(recommendedDailyGoal(310, 0)).toBe(100);
});
