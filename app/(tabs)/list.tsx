import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "expo-router";
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { QuestionFilter, useAppContext } from "@/state/appContext";
import { QuestionType } from "@/constants/Types";
import { Fonts, Radius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { isRtl, useLanguage, useT } from "@/i18n";
import { useStudy } from "@/state/study";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { ProgressBar, ProgressRing } from "@/components/ui/Progress";
import { Screen } from "@/components/ui/Screen";
import { Toggle } from "@/components/ui/Toggle";
import { ExamDateSheet } from "@/components/ExamDateSheet";
import { daysUntil, formatDay, recommendedDailyGoal } from "@/utils/plan";

type Status = "right" | "wrong" | "open";
type Group = Status | "saved";

const PASS_MARK = 17;
const READY_SCORE = 25;
const READY_MASTERY = 0.9;
const BAR_HEIGHT = 72;

export default function ListScreen() {
	const { setQuestionIndex, userAnswers, wholeData, setFilter } = useAppContext();
	const { colors } = useTheme();
	const t = useT();
	const language = useLanguage();
	const rtl = isRtl(language);
	const { bookmarks, exams, dueIds, settings, updateSettings } = useStudy();
	const [dateOpen, setDateOpen] = useState(false);
	const navigation = useNavigation();
	const [visible, setVisible] = useState<Record<Group, boolean>>({ wrong: true, right: false, open: false, saved: false });
	const [viewQuestionText, setViewQuestionText] = useState(false);

	const statusOf = (q: QuestionType): Status => {
		const a = userAnswers[q.id];
		if (a === -1) return "open";
		return a === q.answers.findIndex((item) => item.key === 1) ? "right" : "wrong";
	};

	const grouped = useMemo(() => {
		const g: Record<Group, QuestionType[]> = { wrong: [], right: [], open: [], saved: [] };
		wholeData.forEach((q) => {
			g[statusOf(q)].push(q);
			if (bookmarks.includes(q.id)) g.saved.push(q);
		});
		return g;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [wholeData, userAnswers, bookmarks]);

	const total = wholeData.length || 1;
	const mastery = grouped.right.length / total;
	const answered = grouped.right.length + grouped.wrong.length;
	const dueCount = useMemo(() => {
		const due = new Set(dueIds());
		return wholeData.filter((q) => due.has(q.id)).length;
	}, [dueIds, wholeData]);

	const items = useMemo(() => {
		const seen = new Set<number>();
		return (["wrong", "right", "open", "saved"] as Group[])
			.filter((g) => visible[g])
			.flatMap((g) => grouped[g])
			.filter((q) => (seen.has(q.id) ? false : (seen.add(q.id), true)));
	}, [visible, grouped]);

	const lastExams = exams.slice(-10);
	const passedCount = exams.filter((e) => e.score >= PASS_MARK).length;
	const best = exams.reduce((m, e) => Math.max(m, e.score), 0);
	let strongInARow = 0;
	for (let i = exams.length - 1; i >= 0 && exams[i].score >= READY_SCORE; i--) strongInARow++;
	const examsReady = strongInARow >= 3;
	const ready = examsReady && mastery >= READY_MASTERY;

	const daysLeft = settings.examDate ? daysUntil(settings.examDate) : null;
	const pace = daysLeft !== null && daysLeft > 0 ? recommendedDailyGoal(wholeData.length - grouped.right.length, daysLeft) : null;

	const tone = {
		right: { bg: colors.successSoft, fg: colors.success },
		wrong: { bg: colors.dangerSoft, fg: colors.danger },
		open: { bg: colors.surface, fg: colors.textMuted },
	};

	const goToLearn = (filter: QuestionFilter, index = 0) => {
		setFilter(filter);
		setQuestionIndex(index);
		// @ts-ignore
		navigation.navigate("index");
	};

	const openQuestion = (q: QuestionType) =>
		goToLearn(
			"all",
			wholeData.findIndex((item) => item.id === q.id),
		);

	const stat = (status: Status, label: string) => (
		<View style={styles.stat}>
			<View style={[styles.statDot, { backgroundColor: status === "open" ? colors.textSubtle : tone[status].fg }]} />
			<View>
				<AppText variant="heading">{grouped[status].length}</AppText>
				<AppText variant="caption" tone="muted">
					{label}
				</AppText>
			</View>
		</View>
	);

	const toggle = (g: Group) => setVisible((v) => ({ ...v, [g]: !v[g] }));

	return (
		<Screen title={t("progress.title")} subtitle={t("progress.subtitle")}>
			<Card style={styles.countdown}>
				{settings.examDate && daysLeft !== null ? (
					<>
						<View style={styles.countdownTop}>
							<View style={[styles.countdownDays, { backgroundColor: daysLeft >= 0 ? colors.primarySoft : colors.surfaceAlt }]}>
								<AppText variant="display" tone={daysLeft >= 0 ? "primary" : "muted"}>
									{Math.max(daysLeft, 0)}
								</AppText>
								<AppText variant="caption" tone="muted">
									{t("progress.countdown.days")}
								</AppText>
							</View>
							<View style={styles.flex}>
								<AppText variant="label" tone="muted">
									{t("progress.countdown.title")}
								</AppText>
								<Pressable onPress={() => setDateOpen(true)} accessibilityRole="button">
									<AppText variant="heading">{formatDay(settings.examDate, language)}</AppText>
								</Pressable>
								{daysLeft === 0 ? (
									<AppText variant="caption" tone="success">
										{t("progress.countdown.today")}
									</AppText>
								) : daysLeft < 0 ? (
									<AppText variant="caption" tone="muted">
										{t("progress.countdown.passed")}
									</AppText>
								) : pace ? (
									<AppText variant="caption" tone="muted">
										{t("progress.countdown.pace", { count: pace })}
									</AppText>
								) : null}
							</View>
						</View>
						{pace ? (
							<View
								style={[
									styles.paceRow,
									{ backgroundColor: settings.dailyGoal >= pace ? colors.successSoft : colors.warningSoft },
								]}
							>
								<Ionicons
									name={settings.dailyGoal >= pace ? "checkmark-circle" : "alert-circle"}
									size={18}
									color={settings.dailyGoal >= pace ? colors.success : colors.warning}
								/>
								<AppText variant="caption" style={styles.flex}>
									{settings.dailyGoal >= pace ? t("progress.countdown.onTrack") : t("progress.countdown.behind")}
								</AppText>
								{settings.dailyGoal < pace ? (
									<Button
										label={t("progress.countdown.useGoal", { count: pace })}
										variant="secondary"
										onPress={() => updateSettings({ dailyGoal: pace })}
									/>
								) : null}
							</View>
						) : null}
					</>
				) : (
					<View style={styles.countdownEmpty}>
						<View style={[styles.cardIcon, { backgroundColor: colors.primarySoft }]}>
							<Ionicons name="calendar-outline" size={20} color={colors.primaryText} />
						</View>
						<AppText variant="body" tone="muted" style={styles.flex}>
							{t("progress.countdown.none")}
						</AppText>
					</View>
				)}
				{!settings.examDate || (daysLeft !== null && daysLeft < 0) ? (
					<Button label={t("progress.countdown.set")} icon="calendar-outline" variant="secondary" onPress={() => setDateOpen(true)} />
				) : null}
			</Card>
			<ExamDateSheet visible={dateOpen} onClose={() => setDateOpen(false)} />

			<Card style={styles.summary}>
				<ProgressRing value={mastery} color={colors.success} size={112} stroke={11}>
					<AppText variant="title" style={styles.ringValue}>
						{Math.round(mastery * 100)}%
					</AppText>
					<AppText variant="caption" tone="muted">
						{t("progress.mastered")}
					</AppText>
				</ProgressRing>
				<View style={styles.stats}>
					{stat("right", t("progress.correct"))}
					{stat("wrong", t("progress.wrong"))}
					{stat("open", t("progress.unanswered"))}
				</View>
			</Card>

			<View style={styles.section}>
				<AppText variant="label" tone="muted">
					{t("progress.answeredOf", { count: answered, total: wholeData.length })}
				</AppText>
				<ProgressBar
					segments={[
						{ value: grouped.right.length / total, color: colors.success },
						{ value: grouped.wrong.length / total, color: colors.danger },
					]}
				/>
			</View>

			<Card style={styles.reviewCard}>
				<View style={[styles.cardIcon, { backgroundColor: colors.primarySoft }]}>
					<Ionicons name="refresh" size={20} color={colors.primaryText} />
				</View>
				<View style={styles.flex}>
					<AppText variant="bodyStrong">{t("progress.review.title")}</AppText>
					<AppText variant="caption" tone="muted">
						{dueCount > 0 ? t("progress.review.due", { count: dueCount }) : t("progress.review.none")}
					</AppText>
				</View>
				{dueCount > 0 ? <Button label={t("progress.review.start")} onPress={() => goToLearn("due")} /> : null}
			</Card>

			<Card style={styles.examCard}>
				<View style={styles.examHeader}>
					<AppText variant="heading" style={styles.flex}>
						{t("progress.exams.title")}
					</AppText>
					{exams.length > 0 ? (
						<View style={[styles.readyBadge, { backgroundColor: ready ? colors.successSoft : colors.surfaceAlt }]}>
							<Ionicons
								name={ready ? "shield-checkmark" : "hourglass-outline"}
								size={14}
								color={ready ? colors.success : colors.textMuted}
							/>
							<AppText variant="caption" tone={ready ? "success" : "muted"}>
								{ready ? t("progress.ready") : t("progress.notReady")}
							</AppText>
						</View>
					) : null}
				</View>

				{exams.length === 0 ? (
					<>
						<AppText variant="body" tone="muted">
							{t("progress.exams.none")}
						</AppText>
						<Button
							label={t("progress.exams.start")}
							variant="secondary"
							icon="school-outline"
							// @ts-ignore
							onPress={() => navigation.navigate("practice")}
						/>
					</>
				) : (
					<>
						<View style={styles.chart}>
							<View
								style={[styles.passLine, { bottom: 20 + (PASS_MARK / 33) * BAR_HEIGHT, borderColor: colors.textSubtle }]}
							/>
							{lastExams.map((e, i) => (
								<View key={`${e.at}-${i}`} style={styles.barSlot}>
									<View
										style={[
											styles.bar,
											{
												height: Math.max(4, (e.score / e.total) * BAR_HEIGHT),
												backgroundColor: e.score >= PASS_MARK ? colors.success : colors.danger,
											},
										]}
									/>
									<AppText variant="caption" tone="subtle" style={styles.barLabel}>
										{e.score}
									</AppText>
								</View>
							))}
						</View>
						<View style={styles.examStats}>
							<ExamStat label={t("progress.exams.taken")} value={`${exams.length}`} />
							<ExamStat label={t("progress.exams.passed")} value={`${passedCount}`} />
							<ExamStat label={t("progress.exams.best")} value={`${best}/33`} />
						</View>
						<View style={[styles.readiness, { backgroundColor: colors.surfaceAlt }]}>
							{ready ? (
								<AppText variant="caption" tone="muted">
									{t("progress.ready.body")}
								</AppText>
							) : (
								<>
									<Requirement
										done={examsReady}
										text={t("progress.ready.exams", { count: Math.min(strongInARow, 3) })}
									/>
									<Requirement
										done={mastery >= READY_MASTERY}
										text={t("progress.ready.mastery", { percent: Math.round(mastery * 100) })}
									/>
								</>
							)}
						</View>
					</>
				)}
			</Card>

			<View style={styles.section}>
				<AppText variant="label" tone="muted">
					{t("progress.show")}
				</AppText>
				<View style={styles.chips}>
					<Chip
						label={t("progress.wrong")}
						dot={colors.danger}
						count={grouped.wrong.length}
						selected={visible.wrong}
						onPress={() => toggle("wrong")}
					/>
					<Chip
						label={t("progress.correct")}
						dot={colors.success}
						count={grouped.right.length}
						selected={visible.right}
						onPress={() => toggle("right")}
					/>
					<Chip
						label={t("progress.unanswered")}
						dot={colors.textSubtle}
						count={grouped.open.length}
						selected={visible.open}
						onPress={() => toggle("open")}
					/>
					<Chip
						label={t("progress.saved")}
						icon="star"
						count={grouped.saved.length}
						selected={visible.saved}
						onPress={() => toggle("saved")}
					/>
				</View>
				<View style={[styles.toggleRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
					<AppText variant="bodyStrong" style={styles.flex}>
						{t("progress.showText")}
					</AppText>
					<Toggle value={viewQuestionText} onValueChange={setViewQuestionText} />
				</View>
			</View>

			{items.length === 0 ? (
				<Card style={styles.empty}>
					<Ionicons name="filter-outline" size={28} color={colors.textSubtle} />
					<AppText variant="body" tone="muted" style={styles.centerText}>
						{t("progress.emptyList")}
					</AppText>
				</Card>
			) : viewQuestionText ? (
				<View style={styles.rows}>
					{items.map((q) => {
						const c = tone[statusOf(q)];
						return (
							<Pressable
								key={q.id}
								onPress={() => openQuestion(q)}
								style={({ pressed }) => [
									styles.row,
									{ backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
								]}
							>
								<View style={[styles.rowBadge, { backgroundColor: c.bg }]}>
									<AppText variant="caption" style={[styles.tileText, { color: c.fg }]}>
										{q.id}
									</AppText>
								</View>
								<AppText variant="body" style={styles.flex} numberOfLines={3}>
									{q.question.main}
								</AppText>
								{bookmarks.includes(q.id) ? <Ionicons name="star" size={16} color={colors.warning} /> : null}
								<Ionicons name={rtl ? "chevron-back" : "chevron-forward"} size={18} color={colors.textSubtle} />
							</Pressable>
						);
					})}
				</View>
			) : (
				<View style={styles.grid}>
					{items.map((q) => {
						const status = statusOf(q);
						return (
							<Pressable
								key={q.id}
								onPress={() => openQuestion(q)}
								accessibilityLabel={t("question.label", { id: q.id })}
								style={({ pressed }) => [
									styles.tile,
									{
										backgroundColor: tone[status].bg,
										borderColor: status === "open" ? colors.border : "transparent",
										transform: [{ scale: pressed ? 0.94 : 1 }],
									},
								]}
							>
								<AppText variant="caption" style={[styles.tileText, { color: tone[status].fg }]}>
									{q.id}
								</AppText>
								{bookmarks.includes(q.id) ? (
									<Ionicons name="star" size={10} color={colors.warning} style={styles.tileStar} />
								) : null}
							</Pressable>
						);
					})}
				</View>
			)}
		</Screen>
	);
}

function ExamStat({ label, value }: { label: string; value: string }) {
	return (
		<View style={styles.examStat}>
			<AppText variant="heading">{value}</AppText>
			<AppText variant="caption" tone="muted">
				{label}
			</AppText>
		</View>
	);
}

function Requirement({ done, text }: { done: boolean; text: string }) {
	const { colors } = useTheme();
	return (
		<View style={styles.requirement}>
			<Ionicons name={done ? "checkmark-circle" : "ellipse-outline"} size={18} color={done ? colors.success : colors.textSubtle} />
			<AppText variant="caption" tone={done ? "default" : "muted"} style={styles.flex}>
				{text}
			</AppText>
		</View>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	centerText: { textAlign: "center" },
	summary: { flexDirection: "row", alignItems: "center", gap: 24 },
	ringValue: { fontSize: 24, lineHeight: 28 },
	stats: { flex: 1, gap: 12 },
	stat: { flexDirection: "row", alignItems: "center", gap: 10 },
	statDot: { width: 10, height: 10, borderRadius: 5 },
	section: { gap: 10 },
	reviewCard: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16 },
	countdown: { gap: 14 },
	countdownTop: { flexDirection: "row", alignItems: "center", gap: 16 },
	countdownDays: { minWidth: 92, alignItems: "center", paddingVertical: 12, paddingHorizontal: 10, borderRadius: Radius.md },
	countdownEmpty: { flexDirection: "row", alignItems: "center", gap: 14 },
	paceRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 10, borderRadius: Radius.md },
	cardIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
	examCard: { gap: 14 },
	examHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
	readyBadge: {
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: Radius.pill,
	},
	chart: { height: BAR_HEIGHT + 20, flexDirection: "row", alignItems: "flex-end", gap: 8, paddingBottom: 20 },
	passLine: { position: "absolute", left: 0, right: 0, borderTopWidth: 1, borderStyle: "dashed" },
	barSlot: { flex: 1, maxWidth: 28, alignItems: "center" },
	bar: { width: "100%", borderRadius: 6 },
	barLabel: { position: "absolute", bottom: -20, fontSize: 11, fontVariant: ["tabular-nums"] },
	examStats: { flexDirection: "row", justifyContent: "space-around" },
	examStat: { alignItems: "center" },
	readiness: { gap: 8, padding: 12, borderRadius: Radius.md },
	requirement: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
	chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
	toggleRow: {
		flexDirection: "row",
		alignItems: "center",
		paddingHorizontal: 16,
		paddingVertical: 10,
		borderRadius: Radius.md,
		borderWidth: 1,
	},
	empty: { alignItems: "center", gap: 8, paddingVertical: 28 },
	grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
	tile: {
		width: 52,
		height: 52,
		borderRadius: Radius.sm,
		borderWidth: 1,
		alignItems: "center",
		justifyContent: "center",
	},
	tileStar: { position: "absolute", top: 4, right: 4 },
	tileText: { fontFamily: Fonts.bold, fontSize: 14 },
	rows: { gap: 8 },
	row: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		padding: 12,
		borderRadius: Radius.md,
		borderWidth: 1,
	},
	rowBadge: { minWidth: 40, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
});
