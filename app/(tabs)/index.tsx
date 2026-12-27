import React, { useEffect, useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useCopilot } from "react-native-copilot";

import { QuestionFilter, useAppContext } from "@/state/appContext";
import { QuestionType, translateType } from "@/constants/Types";
import { Fonts, Radius } from "@/constants/theme";
import { germanStates } from "@/assets/js/helper";
import { useTheme } from "@/hooks/useTheme";
import { useT } from "@/i18n";
import { useStudy } from "@/state/study";
import { daysUntil } from "@/utils/plan";
import QuestionBox, { SuggestionTarget } from "@/components/question/Question";
import SubmitSuggestion from "@/components/SubmitSuggestion";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { ProgressBar, ProgressRing } from "@/components/ui/Progress";
import { Screen } from "@/components/ui/Screen";
import { Sheet } from "@/components/ui/Sheet";
import { TourStep } from "@/components/ui/TourStep";

const GOAL_OPTIONS = [5, 10, 20, 30];
const MAX_RESULTS = 30;

const isCorrect = (q: QuestionType, answer: number) => answer === q.answers.findIndex((a) => a.key === 1);

const applyFilter = (
	data: QuestionType[],
	userAnswers: number[],
	filter: QuestionFilter,
	sets: { bookmarks: Set<number>; due: Set<number> },
) => {
	if (filter === "wa") return data.filter((q) => userAnswers[q.id] !== -1 && !isCorrect(q, userAnswers[q.id]));
	if (filter === "ra") return data.filter((q) => userAnswers[q.id] !== -1 && isCorrect(q, userAnswers[q.id]));
	if (filter === "ua") return data.filter((q) => userAnswers[q.id] === -1);
	if (filter === "bm") return data.filter((q) => sets.bookmarks.has(q.id));
	if (filter === "due") return data.filter((q) => sets.due.has(q.id));
	return data;
};

const normalize = (s: string) => s.toLocaleLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

const HomeScreen = () => {
	const { questionIndex, setQuestionIndex, wholeData, userAnswers, state, filter, setFilter, translate } =
		useAppContext();
	const { colors } = useTheme();
	const t = useT();
	const { bookmarks, dueIds, todayCount, streak, settings, updateSettings } = useStudy();
	const { start, copilotEvents } = useCopilot();

	// A snapshot, so answering a question doesn't make it vanish from the current filter.
	const [filteredData, setFilteredData] = useState<QuestionType[]>(wholeData);
	const [suggestion, setSuggestion] = useState<SuggestionTarget | null>(null);
	const [findOpen, setFindOpen] = useState(false);
	const [goalOpen, setGoalOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [findError, setFindError] = useState("");

	const sets = useMemo(() => ({ bookmarks: new Set(bookmarks), due: new Set(dueIds()) }), [bookmarks, dueIds]);

	useEffect(() => {
		setFilteredData(applyFilter(wholeData, userAnswers, filter, sets));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [filter, wholeData]);

	useEffect(() => {
		const markSeen = () => AsyncStorage.setItem("hasSeenWizard", "true").catch(() => {});
		copilotEvents.on("stop", markSeen);
		return () => copilotEvents.off("stop", markSeen);
	}, [copilotEvents]);

	useEffect(() => {
		if (Platform.OS === "web") return;
		AsyncStorage.getItem("hasSeenWizard").then((seen) => {
			if (seen === null) setTimeout(() => start(), 2600);
		});
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const counts = useMemo(() => {
		const count = (f: QuestionFilter) => applyFilter(wholeData, userAnswers, f, sets).length;
		return { all: wholeData.length, due: count("due"), bm: count("bm"), ua: count("ua"), wa: count("wa"), ra: count("ra") };
	}, [wholeData, userAnswers, sets]);

	const total = filteredData.length;
	const index = Math.min(questionIndex, Math.max(total - 1, 0));
	const question = filteredData[index];
	const stateLabel = germanStates.find((s) => s.value === state)?.label ?? "";
	const maxId = wholeData[wholeData.length - 1]?.id ?? wholeData.length;

	const selectFilter = (f: QuestionFilter) => {
		setFilter(f);
		setQuestionIndex(0);
	};

	const go = (delta: number) => setQuestionIndex((prev) => (prev + delta + total) % total);

	const openQuestion = (id: number) => {
		const inFilter = filteredData.findIndex((q) => q.id === id);
		if (inFilter !== -1) {
			setQuestionIndex(inFilter);
		} else {
			setFilter("all");
			setQuestionIndex(wholeData.findIndex((q) => q.id === id));
		}
		setFindOpen(false);
		setQuery("");
		setFindError("");
	};

	const isNumberQuery = /^\d+$/.test(query.trim());
	const tKey = translate.toLowerCase() as keyof QuestionType["question"];
	const results = useMemo(() => {
		const q = normalize(query.trim());
		if (q.length < 2 || isNumberQuery) return [];
		return wholeData
			.filter((item) => {
				const translation = translate !== translateType.NO ? item.question[tKey] : "";
				return normalize(item.question.main).includes(q) || (translation && normalize(translation).includes(q));
			})
			.slice(0, MAX_RESULTS);
	}, [query, isNumberQuery, wholeData, translate, tKey]);

	const submitFind = () => {
		if (!isNumberQuery) return;
		const id = Number(query.trim());
		if (!wholeData.some((q) => q.id === id)) {
			setFindError(t("learn.find.noNumber", { query: query.trim() }));
			return;
		}
		openQuestion(id);
	};

	const filters: { value: QuestionFilter; dot?: string; icon?: "refresh" | "star" }[] = [
		{ value: "all" },
		{ value: "due", icon: "refresh" },
		{ value: "bm", icon: "star" },
		{ value: "ua", dot: colors.textSubtle },
		{ value: "wa", dot: colors.danger },
		{ value: "ra", dot: colors.success },
	];

	const goalProgress = Math.min(todayCount / settings.dailyGoal, 1);
	const daysLeft = settings.examDate ? daysUntil(settings.examDate) : null;

	return (
		<Screen
			title={t("learn.title")}
			subtitle={
				daysLeft === null || daysLeft < 0
					? t("learn.subtitle", { state: stateLabel, count: wholeData.length })
					: daysLeft === 0
						? t("learn.subtitle.examToday", { state: stateLabel })
						: t("learn.subtitle.exam", { state: stateLabel, days: daysLeft })
			}
			right={
				<View style={styles.headerActions}>
					<Pressable
						onPress={() => setGoalOpen(true)}
						accessibilityRole="button"
						accessibilityLabel={`${t("goal.title")}: ${t("goal.today", { count: todayCount, goal: settings.dailyGoal })}`}
						style={({ pressed }) => [
							styles.goalPill,
							{ backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
						]}
					>
						<ProgressRing value={goalProgress} size={30} stroke={4} color={goalProgress >= 1 ? colors.success : colors.primary}>
							<AppText variant="caption" style={styles.goalCount}>
								{todayCount}
							</AppText>
						</ProgressRing>
						<Ionicons name="flame" size={16} color={streak > 0 ? colors.warning : colors.textSubtle} />
						<AppText variant="caption" tone={streak > 0 ? "default" : "subtle"} style={styles.streak}>
							{streak}
						</AppText>
					</Pressable>
					<TourStep order={2} name="goto" text={t("tour.find")}>
						<Pressable
							onPress={() => setFindOpen(true)}
							accessibilityLabel={t("learn.find")}
							style={({ pressed }) => [
								styles.headerButton,
								{ backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
							]}
						>
							<Ionicons name="search" size={20} color={colors.text} />
						</Pressable>
					</TourStep>
				</View>
			}
			toolbar={
				<View style={styles.toolbar}>
					<TourStep order={1} name="filter" text={t("tour.filter")}>
						<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
							{filters.map((f) => (
								<Chip
									key={f.value}
									label={t(`learn.filter.${f.value}`)}
									dot={f.dot}
									icon={f.icon}
									count={counts[f.value]}
									selected={filter === f.value}
									onPress={() => selectFilter(f.value)}
								/>
							))}
						</ScrollView>
					</TourStep>
					{total > 0 && (
						<View style={styles.positionRow}>
							<View style={styles.flex}>
								<ProgressBar segments={[{ value: (index + 1) / total, color: colors.primary }]} height={6} />
							</View>
							<AppText variant="caption" tone="muted" style={styles.position}>
								{index + 1} / {total}
							</AppText>
						</View>
					)}
				</View>
			}
			footer={
				total > 0 ? (
					<View style={[styles.footer, { borderTopColor: colors.border }]}>
						<TourStep order={3} name="prev" text={t("tour.prev")}>
							<Button variant="secondary" icon="chevron-back" onPress={() => go(-1)} accessibilityLabel={t("learn.previous")} />
						</TourStep>
						<View style={styles.flex}>
							<TourStep order={4} name="next" text={t("tour.next")}>
								<Button label={t("learn.next")} iconRight="arrow-forward" onPress={() => go(1)} />
							</TourStep>
						</View>
					</View>
				) : null
			}
		>
			{question ? (
				<QuestionBox key={question.id} question={question} onSuggest={setSuggestion} />
			) : (
				<Card style={styles.empty}>
					<Ionicons
						name={filter === "bm" ? "star-outline" : filter === "due" ? "checkmark-done-outline" : "sparkles-outline"}
						size={36}
						color={colors.primaryText}
					/>
					<AppText variant="heading">{t("learn.empty.title")}</AppText>
					<AppText variant="body" tone="muted" style={styles.center}>
						{filter === "bm" ? t("learn.empty.bm") : filter === "due" ? t("learn.empty.due") : t("learn.empty.body")}
					</AppText>
					<Button label={t("learn.showAll")} variant="secondary" onPress={() => selectFilter("all")} />
				</Card>
			)}

			<SubmitSuggestion target={suggestion} onClose={() => setSuggestion(null)} />

			<Sheet
				visible={findOpen}
				onClose={() => {
					setFindOpen(false);
					setFindError("");
				}}
				title={t("learn.find")}
				subtitle={t("learn.find.subtitle", { max: maxId })}
			>
				<View style={styles.find}>
					<TextInput
						autoFocus
						value={query}
						onChangeText={(text) => {
							setQuery(text);
							setFindError("");
						}}
						onSubmitEditing={submitFind}
						returnKeyType="search"
						placeholder={t("learn.find.placeholder")}
						placeholderTextColor={colors.textSubtle}
						style={[
							styles.findInput,
							{ backgroundColor: colors.surfaceAlt, borderColor: findError ? colors.danger : colors.border, color: colors.text },
						]}
					/>
					{findError ? (
						<AppText variant="caption" tone="danger">
							{findError}
						</AppText>
					) : null}
					{isNumberQuery ? (
						<Button label={t("learn.find.go")} iconRight="arrow-forward" size="lg" onPress={submitFind} />
					) : query.trim().length >= 2 ? (
						results.length === 0 ? (
							<AppText variant="body" tone="muted">
								{t("learn.find.noMatch", { query: query.trim() })}
							</AppText>
						) : (
							<View style={styles.results}>
								<AppText variant="label" tone="muted">
									{t("learn.find.matches", { count: results.length })}
								</AppText>
								{results.map((item) => (
									<Pressable
										key={item.id}
										onPress={() => openQuestion(item.id)}
										style={({ pressed }) => [
											styles.result,
											{ backgroundColor: pressed ? colors.surfaceAlt : "transparent", borderColor: colors.border },
										]}
									>
										<View style={[styles.resultId, { backgroundColor: colors.primarySoft }]}>
											<AppText variant="caption" tone="primary">
												{item.id}
											</AppText>
										</View>
										<AppText variant="body" style={styles.flex} numberOfLines={2}>
											{item.question.main}
										</AppText>
									</Pressable>
								))}
							</View>
						)
					) : null}
				</View>
			</Sheet>

			<Sheet visible={goalOpen} onClose={() => setGoalOpen(false)} title={t("goal.title")} subtitle={t("goal.subtitle")}>
				<View style={styles.goal}>
					<ProgressRing value={goalProgress} size={132} stroke={12} color={goalProgress >= 1 ? colors.success : colors.primary}>
						<AppText variant="display">{todayCount}</AppText>
						<AppText variant="caption" tone="muted">
							/ {settings.dailyGoal}
						</AppText>
					</ProgressRing>
					<AppText variant="bodyStrong" tone={goalProgress >= 1 ? "success" : "default"}>
						{goalProgress >= 1 ? t("goal.done") : t("goal.today", { count: todayCount, goal: settings.dailyGoal })}
					</AppText>
					<View style={[styles.streakRow, { backgroundColor: colors.warningSoft }]}>
						<Ionicons name="flame" size={18} color={colors.warning} />
						<AppText variant="caption">{streak > 0 ? t("goal.streak", { count: streak }) : t("goal.streakNone")}</AppText>
					</View>
					<View style={styles.goalOptions}>
						{GOAL_OPTIONS.map((n) => (
							<Chip
								key={n}
								label={t("goal.perDay", { count: n })}
								selected={settings.dailyGoal === n}
								onPress={() => updateSettings({ dailyGoal: n })}
							/>
						))}
					</View>
				</View>
			</Sheet>
		</Screen>
	);
};

const styles = StyleSheet.create({
	flex: { flex: 1 },
	center: { textAlign: "center" },
	headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
	headerButton: {
		width: 44,
		height: 44,
		borderRadius: Radius.md,
		borderWidth: 1,
		alignItems: "center",
		justifyContent: "center",
	},
	goalPill: {
		flexDirection: "row",
		alignItems: "center",
		gap: 4,
		height: 44,
		paddingLeft: 7,
		paddingRight: 12,
		borderRadius: Radius.md,
		borderWidth: 1,
	},
	goalCount: { fontSize: 11, lineHeight: 14, fontFamily: Fonts.bold },
	streak: { fontFamily: Fonts.bold, fontVariant: ["tabular-nums"] },
	toolbar: { gap: 14, paddingBottom: 14 },
	chips: { gap: 8, paddingHorizontal: 20 },
	positionRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20 },
	position: { minWidth: 64, textAlign: "right", fontVariant: ["tabular-nums"] },
	footer: {
		flexDirection: "row",
		gap: 10,
		paddingHorizontal: 20,
		paddingVertical: 12,
		borderTopWidth: StyleSheet.hairlineWidth,
	},
	empty: { alignItems: "center", gap: 10, paddingVertical: 32 },
	find: { gap: 12, paddingBottom: 8 },
	findInput: {
		height: 56,
		borderWidth: 1,
		borderRadius: Radius.md,
		paddingHorizontal: 16,
		fontSize: 18,
		fontFamily: Fonts.medium,
	},
	results: { gap: 6 },
	result: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		padding: 12,
		borderRadius: Radius.md,
		borderWidth: StyleSheet.hairlineWidth,
	},
	resultId: { minWidth: 40, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
	goal: { alignItems: "center", gap: 14, paddingBottom: 12 },
	streakRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.pill },
	goalOptions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
});

export default HomeScreen;
