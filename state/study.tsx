import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const KEY_HISTORY = "@answer_history";
const KEY_BOOKMARKS = "@bookmarks";
const KEY_EXAMS = "@exam_history";
const KEY_ACTIVITY = "@daily_activity";
const KEY_SETTINGS = "@study_settings";

const DAY_MS = 24 * 60 * 60 * 1000;
// Leitner boxes: how many days until a question comes back for review.
const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 14];
const MAX_EXAMS = 50;
const ACTIVITY_DAYS_KEPT = 120;

export type AnswerRecord = { attempts: number; correct: number; lastAt: number; box: number; due: number };
export type ExamRecord = {
	at: number;
	state: string;
	score: number;
	total: number;
	answered: number;
	wrongIds: number[];
	secondsUsed: number;
};
export type AppLanguage = "en" | "de" | "fa" | "ar" | "tr" | "ru" | "uk";
export type StudySettings = {
	dailyGoal: number;
	reminder: { enabled: boolean; hour: number; minute: number };
	/** null until chosen; the UI falls back to the device language. */
	appLanguage: AppLanguage | null;
	/** "YYYY-MM-DD", or null when the user has no date yet. */
	examDate: string | null;
	/** The first-launch setup wizard has been completed (or skipped for existing users). */
	onboarded: boolean;
};

export const DEFAULT_SETTINGS: StudySettings = {
	dailyGoal: 10,
	reminder: { enabled: false, hour: 19, minute: 0 },
	appLanguage: null,
	examDate: null,
	onboarded: false,
};

/** Local calendar day, e.g. "2026-10-27". */
export const dayKey = (date = new Date()) =>
	`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export type StudyContextType = {
	history: Record<number, AnswerRecord>;
	bookmarks: number[];
	exams: ExamRecord[];
	activity: Record<string, number>;
	settings: StudySettings;
	recordAnswer: (id: number, correct: boolean) => void;
	toggleBookmark: (id: number) => void;
	isBookmarked: (id: number) => boolean;
	/** Answered questions that are due for another look (wrong, or their review interval has passed). */
	dueIds: () => number[];
	saveExam: (exam: ExamRecord) => void;
	updateSettings: (patch: Partial<StudySettings>) => void;
	todayCount: number;
	streak: number;
};

const StudyContext = createContext<StudyContextType | null>(null);

export const StudyProvider = StudyContext.Provider;

/** Settings without requiring the provider (falls back to defaults), for components that may render outside it. */
export function useStudySettings(): StudySettings {
	return useContext(StudyContext)?.settings ?? DEFAULT_SETTINGS;
}

export function useStudy() {
	const ctx = useContext(StudyContext);
	if (!ctx) throw new Error("useStudy must be used inside StudyProvider");
	return ctx;
}

const readJson = async <T,>(key: string, fallback: T): Promise<T> => {
	try {
		const raw = await AsyncStorage.getItem(key);
		return raw ? (JSON.parse(raw) as T) : fallback;
	} catch {
		return fallback;
	}
};

/** Owns the study data, loads it once and persists every change. Used by the root layout. */
export function useStudyStore() {
	const [loaded, setLoaded] = useState(false);
	const [history, setHistory] = useState<Record<number, AnswerRecord>>({});
	const [bookmarks, setBookmarks] = useState<number[]>([]);
	const [exams, setExams] = useState<ExamRecord[]>([]);
	const [activity, setActivity] = useState<Record<string, number>>({});
	const [settings, setSettings] = useState<StudySettings>(DEFAULT_SETTINGS);

	useEffect(() => {
		(async () => {
			setHistory(await readJson(KEY_HISTORY, {}));
			setBookmarks(await readJson(KEY_BOOKMARKS, []));
			setExams(await readJson(KEY_EXAMS, []));
			setActivity(await readJson(KEY_ACTIVITY, {}));
			const stored = await readJson<Partial<StudySettings>>(KEY_SETTINGS, {});
			if (stored.onboarded === undefined) {
				// People who used the app before the setup wizard existed skip it.
				const answers = await readJson<number[]>("@user_answers", []);
				stored.onboarded = answers.some((a) => a !== -1);
			}
			setSettings({ ...DEFAULT_SETTINGS, ...stored, reminder: { ...DEFAULT_SETTINGS.reminder, ...stored.reminder } });
			setLoaded(true);
		})();
	}, []);

	const persist = (key: string, value: unknown) => {
		if (loaded) AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
	};
	// eslint-disable-next-line react-hooks/exhaustive-deps
	useEffect(() => persist(KEY_HISTORY, history), [history]);
	// eslint-disable-next-line react-hooks/exhaustive-deps
	useEffect(() => persist(KEY_BOOKMARKS, bookmarks), [bookmarks]);
	// eslint-disable-next-line react-hooks/exhaustive-deps
	useEffect(() => persist(KEY_EXAMS, exams), [exams]);
	// eslint-disable-next-line react-hooks/exhaustive-deps
	useEffect(() => persist(KEY_ACTIVITY, activity), [activity]);
	// eslint-disable-next-line react-hooks/exhaustive-deps
	useEffect(() => persist(KEY_SETTINGS, settings), [settings]);

	const recordAnswer = useCallback((id: number, correct: boolean) => {
		const now = Date.now();
		setHistory((prev) => {
			const old = prev[id] ?? { attempts: 0, correct: 0, lastAt: 0, box: 0, due: 0 };
			const box = correct ? Math.min(old.box + 1, BOX_INTERVAL_DAYS.length - 1) : 0;
			return {
				...prev,
				[id]: {
					attempts: old.attempts + 1,
					correct: old.correct + (correct ? 1 : 0),
					lastAt: now,
					box,
					due: now + BOX_INTERVAL_DAYS[box] * DAY_MS,
				},
			};
		});
		setActivity((prev) => {
			const today = dayKey();
			const cutoff = dayKey(new Date(now - ACTIVITY_DAYS_KEPT * DAY_MS));
			const next: Record<string, number> = {};
			for (const [k, v] of Object.entries(prev)) if (k >= cutoff) next[k] = v;
			next[today] = (next[today] ?? 0) + 1;
			return next;
		});
	}, []);

	const toggleBookmark = useCallback((id: number) => {
		setBookmarks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
	}, []);

	const saveExam = useCallback((exam: ExamRecord) => {
		setExams((prev) => [...prev, exam].slice(-MAX_EXAMS));
	}, []);

	const updateSettings = useCallback((patch: Partial<StudySettings>) => {
		setSettings((prev) => ({ ...prev, ...patch }));
	}, []);

	const value = useMemo<StudyContextType>(() => {
		const todayCount = activity[dayKey()] ?? 0;
		// A streak counts consecutive days that met the goal; today only breaks it once the day is over.
		let streak = 0;
		const day = new Date();
		if (todayCount < settings.dailyGoal) day.setDate(day.getDate() - 1);
		while ((activity[dayKey(day)] ?? 0) >= settings.dailyGoal) {
			streak++;
			day.setDate(day.getDate() - 1);
		}
		return {
			history,
			bookmarks,
			exams,
			activity,
			settings,
			recordAnswer,
			toggleBookmark,
			isBookmarked: (id) => bookmarks.includes(id),
			dueIds: () => {
				const now = Date.now();
				return Object.entries(history)
					.filter(([, r]) => r.due <= now)
					.map(([id]) => Number(id));
			},
			saveExam,
			updateSettings,
			todayCount,
			streak,
		};
	}, [history, bookmarks, exams, activity, settings, recordAnswer, toggleBookmark, saveExam, updateSettings]);

	return { loaded, value };
}
