const DAY_MS = 24 * 60 * 60 * 1000;
// The last days before the exam are kept free for mock exams.
const MOCK_EXAM_DAYS = 3;
// Every question is seen twice: once to learn it, once to review it.
const PASSES = 2;
const MIN_GOAL = 10;
const MAX_GOAL = 100;

/** Parses "YYYY-MM-DD" as a local date. */
export const parseDay = (day: string) => {
	const [y, m, d] = day.split("-").map(Number);
	return new Date(y, m - 1, d);
};

/** Whole calendar days from today until the given "YYYY-MM-DD" (0 = today, negative = past). */
export function daysUntil(day: string, now = new Date()) {
	const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	return Math.round((parseDay(day).getTime() - today.getTime()) / DAY_MS);
}

/** Questions per day needed to learn and review the remaining questions before the exam. */
export function recommendedDailyGoal(remainingQuestions: number, daysLeft: number) {
	const studyDays = Math.max(daysLeft - MOCK_EXAM_DAYS, 1);
	const perDay = Math.ceil((remainingQuestions * PASSES) / studyDays);
	const rounded = Math.ceil(perDay / 5) * 5;
	return Math.min(Math.max(rounded, MIN_GOAL), MAX_GOAL);
}

export function formatDay(day: string, language: string) {
	try {
		return new Intl.DateTimeFormat(language, { day: "numeric", month: "long", year: "numeric" }).format(parseDay(day));
	} catch {
		return day;
	}
}
