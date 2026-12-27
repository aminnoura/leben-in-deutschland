import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useAppContext } from "@/state/appContext";
import { translateType } from "@/constants/Types";
import { Radius } from "@/constants/theme";
import { germanStates } from "@/assets/js/helper";
import { useTheme } from "@/hooks/useTheme";
import { confirm } from "@/utils/confirm";
import { useT } from "@/i18n";
import { useStudy } from "@/state/study";
import { AnswerOption, AnswerState } from "@/components/ui/AnswerOption";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar, ProgressRing } from "@/components/ui/Progress";
import { Screen } from "@/components/ui/Screen";

const EXAM_DURATION_SEC = 60 * 60;
const PASS_MARK = 17;

function shuffle<T>(arr: T[]) {
	const a = [...arr];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

function formatTime(sec: number) {
	const m = Math.floor(sec / 60);
	const s = sec % 60;
	const mm = String(m).padStart(2, "0");
	const ss = String(s).padStart(2, "0");
	return `${mm}:${ss}`;
}

const tKey = (t: any) => (typeof t === "string" ? t.toLowerCase() : "no");

export default function PracticeScreen() {
	const { wholeData, exam, setExam, state, translate } = useAppContext();
	const { colors } = useTheme();
	const t = useT();
	const { saveExam, recordAnswer } = useStudy();
	const savedRef = useRef(false);
	const [remainingSec, setRemainingSec] = useState(EXAM_DURATION_SEC);
	const [submitted, setSubmitted] = useState(false);
	const [reviewMode, setReviewMode] = useState(false);

	const stateLabel = germanStates.find((s) => s.value === state)?.label ?? String(state).toUpperCase();

	const startExam = () => {
		const generalPool = wholeData.filter((q: any) => Number(q.id) >= 1 && Number(q.id) <= 300);
		const statePool = wholeData.filter((q: any) => Number(q.id) >= 301 && Number(q.id) <= 310);

		const pickUnique = (pool: any[], count: number, excludeIds = new Set<string>()) => {
			const picked: any[] = [];
			const used = new Set<string>(excludeIds);

			for (const q of shuffle(pool)) {
				const key = String(q.id);
				if (used.has(key)) continue;
				used.add(key);
				picked.push(q);
				if (picked.length === count) break;
			}

			return picked;
		};

		const pickedState = pickUnique(statePool, 3);
		const pickedStateIds = new Set(pickedState.map((q: any) => String(q.id)));
		const pickedGeneral = pickUnique(generalPool, 30, pickedStateIds);

		const selected = [...pickedGeneral, ...pickedState];

		const answers: Record<number, number> = {};
		selected.forEach((q: any) => (answers[q.id] = -1));

		setExam({
			active: true,
			bundesland: state,
			questions: selected,
			index: 0,
			answers,
			startedAt: Date.now(),
			durationSec: EXAM_DURATION_SEC,
		});

		setRemainingSec(EXAM_DURATION_SEC);
		setSubmitted(false);
		setReviewMode(false);
		savedRef.current = false;
	};

	const stopAndSubmit = () => {
		setSubmitted(true);
		setReviewMode(false);
		setExam((prev: any) => ({ ...prev, active: false }));
	};

	const resetTest = () => {
		setSubmitted(false);
		setReviewMode(false);
		setRemainingSec(EXAM_DURATION_SEC);
		setExam({
			active: false,
			bundesland: state,
			questions: [],
			index: 0,
			answers: {},
			startedAt: null,
			durationSec: EXAM_DURATION_SEC,
		});
	};

	useEffect(() => {
		if (!exam.active || submitted) return;

		const tick = setInterval(() => {
			setRemainingSec((prev) => {
				if (prev <= 1) {
					clearInterval(tick);
					stopAndSubmit();
					return 0;
				}
				return prev - 1;
			});
		}, 1000);

		return () => clearInterval(tick);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [exam.active, submitted]);

	const current = exam.questions?.[exam.index];

	const correctIndexFor = (q: any) => q.answers.findIndex((a: any) => a.key === 1);

	const score = useMemo(() => {
		if (!exam.questions?.length) return { correct: 0, answered: 0, total: 0 };
		let correct = 0;
		let answered = 0;
		for (const q of exam.questions as any[]) {
			const a = exam.answers?.[q.id] ?? -1;
			if (a !== -1) answered++;
			if (a !== -1 && a === correctIndexFor(q)) correct++;
		}
		return { correct, answered, total: exam.questions.length };
	}, [exam.questions, exam.answers]);

	const passed = score.correct >= PASS_MARK;

	// Runs once per submitted exam (also when the timer submits it).
	useEffect(() => {
		if (!submitted || savedRef.current || !exam.questions?.length) return;
		savedRef.current = true;
		const wrongIds: number[] = [];
		for (const q of exam.questions as any[]) {
			const a = exam.answers?.[q.id] ?? -1;
			if (a === -1) continue;
			const right = a === correctIndexFor(q);
			recordAnswer(q.id, right);
			if (!right) wrongIds.push(q.id);
		}
		saveExam({
			at: Date.now(),
			state: exam.bundesland,
			score: score.correct,
			total: score.total,
			answered: score.answered,
			wrongIds,
			secondsUsed: EXAM_DURATION_SEC - remainingSec,
		});
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [submitted]);

	const onSelectAnswer = (answerIndex: number) => {
		if (!current) return;
		if (submitted || reviewMode) return;
		setExam((prev: any) => ({
			...prev,
			answers: { ...prev.answers, [current.id]: answerIndex },
		}));
	};

	const goNext = () => setExam((p: any) => ({ ...p, index: Math.min(p.index + 1, p.questions.length - 1) }));
	const goPrev = () => setExam((p: any) => ({ ...p, index: Math.max(p.index - 1, 0) }));

	const answerState = (q: any, idx: number): AnswerState => {
		const chosen = exam.answers?.[q.id] ?? -1;
		if (!reviewMode) return chosen === idx ? "selected" : "idle";

		const correct = correctIndexFor(q);
		if (idx === correct) return "correct";
		if (chosen !== -1 && idx === chosen) return "wrong";
		return "idle";
	};

	const confirmSubmit = () => {
		const open = score.total - score.answered;
		confirm(
			t("exam.submit.title"),
			open > 0 ? t("exam.submit.open", { count: open }) : t("exam.submit.ready"),
			t("exam.submit"),
			stopAndSubmit,
			t("common.cancel"),
		);
	};

	const confirmQuit = () => confirm(t("exam.quit.title"), t("exam.quit.body"), t("exam.quit"), resetTest, t("common.cancel"));

	const isFirst = exam.index === 0;
	const isLast = exam.index === (exam.questions?.length ?? 1) - 1;

	const confirmExitReview = () =>
		confirm(t("exam.exitReview.title"), t("exam.exitReview.body"), t("exam.exit"), () => {
			setReviewMode(false);
			setExam((p: any) => ({ ...p, index: 0 }));
		}, t("common.cancel"));

	const showTranslation = reviewMode && translate !== translateType.NO && translate !== undefined;
	const lowTime = remainingSec < 5 * 60;

	// ---- Intro ----
	if (!exam.active && !submitted) {
		const facts: { icon: keyof typeof Ionicons.glyphMap; value: string; label: string }[] = [
			{ icon: "help-circle-outline", value: "33", label: t("exam.fact.questions") },
			{ icon: "time-outline", value: t("exam.fact.minutes", { count: 60 }), label: t("exam.fact.time") },
			{ icon: "ribbon-outline", value: `${PASS_MARK}`, label: t("exam.fact.pass") },
			{ icon: "location-outline", value: stateLabel, label: t("exam.fact.state") },
		];
		return (
			<Screen title={t("exam.title")} subtitle={t("exam.subtitle")}>
				<Card style={[styles.hero, { backgroundColor: colors.primary }]}>
					<View style={styles.heroIcon}>
						<Ionicons name="school" size={28} color="#FFFFFF" />
					</View>
					<AppText variant="title" tone="inverse">
						{t("exam.hero.title")}
					</AppText>
					<AppText variant="body" style={styles.heroText}>
						{t("exam.hero.body", { state: stateLabel })}
					</AppText>
				</Card>

				<View style={styles.facts}>
					{facts.map((f) => (
						<Card key={f.label} style={styles.fact}>
							<Ionicons name={f.icon} size={22} color={colors.primaryText} />
							<AppText variant="heading" numberOfLines={1}>
								{f.value}
							</AppText>
							<AppText variant="caption" tone="muted">
								{f.label}
							</AppText>
						</Card>
					))}
				</View>

				<Button label={t("exam.start")} iconRight="arrow-forward" size="lg" onPress={startExam} />
			</Screen>
		);
	}

	// ---- Result ----
	if (!reviewMode && submitted) {
		return (
			<Screen title={t("exam.result")} subtitle={t("exam.result.subtitle", { state: stateLabel })}>
				<Card style={styles.result}>
					<ProgressRing
						value={score.total ? score.correct / score.total : 0}
						color={passed ? colors.success : colors.danger}
						size={168}
						stroke={14}
					>
						<AppText variant="display">{score.correct}</AppText>
						<AppText variant="caption" tone="muted">
							{t("exam.result.of", { total: score.total })}
						</AppText>
					</ProgressRing>
					<View
						style={[styles.verdict, { backgroundColor: passed ? colors.successSoft : colors.dangerSoft }]}
					>
						<Ionicons
							name={passed ? "trophy" : "refresh-circle"}
							size={20}
							color={passed ? colors.success : colors.danger}
						/>
						<AppText variant="bodyStrong" tone={passed ? "success" : "danger"}>
							{passed ? t("exam.result.passed") : t("exam.result.failed")}
						</AppText>
					</View>
					<AppText variant="body" tone="muted" style={styles.centerText}>
						{passed
							? t("exam.result.passedBody", { pass: PASS_MARK, score: score.correct })
							: t("exam.result.failedBody", { pass: PASS_MARK, missing: PASS_MARK - score.correct })}
					</AppText>
					<View style={styles.resultStats}>
						<ResultStat label={t("exam.answered")} value={score.answered} />
						<ResultStat label={t("exam.correct")} value={score.correct} />
						<ResultStat label={t("exam.wrong")} value={score.answered - score.correct} />
					</View>
					<View style={styles.savedRow}>
						<Ionicons name="checkmark-circle-outline" size={16} color={colors.textSubtle} />
						<AppText variant="caption" tone="subtle">
							{t("exam.result.saved")}
						</AppText>
					</View>
				</Card>

				<Button
					label={t("exam.reviewAnswers")}
					icon="eye-outline"
					size="lg"
					onPress={() => {
						setExam((p: any) => ({ ...p, index: 0 }));
						setReviewMode(true);
					}}
				/>
				<Button label={t("exam.newExam")} icon="refresh" variant="secondary" size="lg" onPress={resetTest} />
			</Screen>
		);
	}

	if (!current) return null;

	// ---- Exam in progress & review ----
	return (
		<Screen
			title={reviewMode ? t("exam.review") : t("exam.title")}
			subtitle={
				reviewMode
					? t("exam.score", { score: score.correct, total: score.total })
					: t("exam.progress", { answered: score.answered, total: score.total })
			}
			right={
				reviewMode ? (
					<Button label={t("exam.done")} variant="secondary" onPress={confirmExitReview} />
				) : (
					<View
						style={[
							styles.timer,
							{ backgroundColor: lowTime ? colors.dangerSoft : colors.surface, borderColor: colors.border },
						]}
					>
						<Ionicons name="time-outline" size={16} color={lowTime ? colors.danger : colors.text} />
						<AppText variant="bodyStrong" tone={lowTime ? "danger" : "default"} style={styles.tabular}>
							{formatTime(remainingSec)}
						</AppText>
					</View>
				)
			}
			toolbar={
				<View style={styles.toolbar}>
					<View style={styles.flex}>
						<ProgressBar segments={[{ value: (exam.index + 1) / exam.questions.length, color: colors.primary }]} height={6} />
					</View>
					<AppText variant="caption" tone="muted" style={styles.tabular}>
						{exam.index + 1} / {exam.questions.length}
					</AppText>
				</View>
			}
			footer={
				<View style={[styles.footer, { borderTopColor: colors.border }]}>
					<Button variant="secondary" icon="chevron-back" onPress={goPrev} disabled={isFirst} accessibilityLabel={t("exam.previous")} />
					<View style={styles.flex}>
						{reviewMode || !isLast ? (
							<Button label={t("exam.next")} iconRight="arrow-forward" onPress={goNext} disabled={isLast} />
						) : (
							<Button label={t("exam.submit")} icon="checkmark-done" variant="success" onPress={confirmSubmit} />
						)}
					</View>
				</View>
			}
		>
			<Card style={styles.questionCard}>
				<AppText variant="label" tone="primary">
					{t("exam.questionN", { n: exam.index + 1 })}
				</AppText>
				<AppText variant="heading">{current.question?.main}</AppText>
				{showTranslation && (
					<AppText variant="body" tone="muted" style={styles.translation}>
						{/* @ts-ignore */}
						{current?.question?.[tKey(translate)]}
					</AppText>
				)}
				<View style={styles.answers}>
					{current.answers?.map((a: any, idx: number) => (
						<AnswerOption
							key={idx}
							index={idx}
							text={a?.content?.main}
							translation={showTranslation ? a?.content?.[tKey(translate)] : undefined}
							rtl={translate === translateType.PE || translate === translateType.AR}
							state={answerState(current, idx)}
							onPress={() => onSelectAnswer(idx)}
							disabled={submitted || reviewMode}
						/>
					))}
				</View>
			</Card>
			{!reviewMode && <Button label={t("exam.quit")} variant="ghost" onPress={confirmQuit} />}
		</Screen>
	);
}

function ResultStat({ label, value }: { label: string; value: number }) {
	return (
		<View style={styles.resultStat}>
			<AppText variant="heading">{value}</AppText>
			<AppText variant="caption" tone="muted">
				{label}
			</AppText>
		</View>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	centerText: { textAlign: "center" },
	tabular: { fontVariant: ["tabular-nums"] },
	hero: { gap: 10, paddingVertical: 24 },
	heroIcon: {
		width: 52,
		height: 52,
		borderRadius: 16,
		backgroundColor: "rgba(255,255,255,0.18)",
		alignItems: "center",
		justifyContent: "center",
		marginBottom: 4,
	},
	heroText: { color: "rgba(255,255,255,0.85)" },
	facts: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
	fact: { flexBasis: "47%", flexGrow: 1, gap: 6, padding: 16 },
	result: { alignItems: "center", gap: 16, paddingVertical: 28 },
	verdict: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		paddingHorizontal: 16,
		paddingVertical: 8,
		borderRadius: Radius.pill,
	},
	resultStats: { flexDirection: "row", alignSelf: "stretch", justifyContent: "space-around", marginTop: 4 },
	resultStat: { alignItems: "center" },
	savedRow: { flexDirection: "row", alignItems: "center", gap: 6 },
	timer: {
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		paddingHorizontal: 12,
		height: 40,
		borderRadius: Radius.pill,
		borderWidth: 1,
	},
	toolbar: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 14 },
	questionCard: { gap: 14 },
	translation: { fontFamily: undefined, fontSize: 15 },
	answers: { gap: 10, marginTop: 4 },
	footer: {
		flexDirection: "row",
		gap: 10,
		paddingHorizontal: 20,
		paddingVertical: 12,
		borderTopWidth: StyleSheet.hairlineWidth,
	},
});
