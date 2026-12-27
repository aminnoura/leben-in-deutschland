import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext } from "@/state/appContext";
import { germanStates } from "@/assets/js/helper";
import { translateType } from "@/constants/Types";
import { MAX_CONTENT_WIDTH, Radius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { APP_LANGUAGES, deviceLanguage, isRtl, StringKey, translate } from "@/i18n";
import { AppLanguage, useStudy } from "@/state/study";
import { daysUntil, formatDay, recommendedDailyGoal } from "@/utils/plan";
import { remindersSupported, scheduleDailyReminder } from "@/utils/reminders";
import { BrandMark } from "@/components/brand/BrandMark";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Calendar } from "@/components/ui/Calendar";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Toggle } from "@/components/ui/Toggle";

// Survives the restart that switching to a right-to-left language needs on phones.
const STEP_KEY = "@onboarding_step";
const STEPS = ["language", "translation", "state", "date", "plan", "ready"] as const;

const TRANSLATIONS: { value: translateType; label: string }[] = [
	{ value: translateType.EN, label: "English" },
	{ value: translateType.PE, label: "فارسی" },
	{ value: translateType.AR, label: "العربية" },
	{ value: translateType.TR, label: "Türkçe" },
	{ value: translateType.RU, label: "Русский" },
	{ value: translateType.UK, label: "Українська" },
];
const TRANSLATION_FOR_LANGUAGE: Record<AppLanguage, translateType> = {
	en: translateType.EN,
	de: translateType.NO,
	fa: translateType.PE,
	ar: translateType.AR,
	tr: translateType.TR,
	ru: translateType.RU,
	uk: translateType.UK,
};

function Option({ label, hint, selected, onPress }: { label: string; hint?: string; selected: boolean; onPress: () => void }) {
	const { colors } = useTheme();
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityState={{ selected }}
			style={({ pressed }) => [
				styles.option,
				{
					backgroundColor: selected ? colors.primarySoft : colors.surface,
					borderColor: selected ? colors.primary : colors.border,
					opacity: pressed ? 0.85 : 1,
				},
			]}
		>
			<View style={styles.flex}>
				<AppText variant="bodyStrong" tone={selected ? "primary" : "default"}>
					{label}
				</AppText>
				{hint ? (
					<AppText variant="caption" tone="muted">
						{hint}
					</AppText>
				) : null}
			</View>
			<Ionicons
				name={selected ? "checkmark-circle" : "ellipse-outline"}
				size={22}
				color={selected ? colors.primaryText : colors.textSubtle}
			/>
		</Pressable>
	);
}

export function Onboarding() {
	const { colors } = useTheme();
	const insets = useSafeAreaInsets();
	const { state, setState, translate: translation, setTranslate, wholeData, userAnswers } = useAppContext();
	const { settings, updateSettings } = useStudy();

	const [step, setStep] = useState(0);
	const [language, setLanguage] = useState<AppLanguage>(settings.appLanguage ?? deviceLanguage());
	const [examDate, setExamDate] = useState<string | null>(settings.examDate);
	const [noDate, setNoDate] = useState(false);
	const [goal, setGoal] = useState(settings.dailyGoal);
	const [goalTouched, setGoalTouched] = useState(false);
	const [reminder, setReminder] = useState(settings.reminder.enabled);

	// The wizard previews the language being picked before it's saved.
	const t = (key: StringKey, vars?: Record<string, string | number>) => translate(language, key, vars);
	const rtl = isRtl(language);

	useEffect(() => {
		AsyncStorage.getItem(STEP_KEY).then((saved) => {
			if (saved) setStep(Math.min(Number(saved), STEPS.length - 1));
		});
	}, []);

	const remaining = useMemo(() => {
		const correct = wholeData.filter((q) => {
			const a = userAnswers[q.id];
			return a !== -1 && q.answers[a]?.key === 1;
		}).length;
		return wholeData.length - correct;
	}, [wholeData, userAnswers]);

	const daysLeft = examDate ? daysUntil(examDate) : null;
	const suggested = daysLeft !== null && daysLeft > 0 ? recommendedDailyGoal(remaining, daysLeft) : null;
	const goalOptions = Array.from(new Set([...(suggested ? [suggested] : []), 10, 20, 30, 50])).sort((a, b) => a - b);

	useEffect(() => {
		if (suggested && !goalTouched) setGoal(suggested);
	}, [suggested, goalTouched]);

	const go = (next: number) => {
		setStep(next);
		AsyncStorage.setItem(STEP_KEY, String(next)).catch(() => {});
	};

	const next = () => {
		const current = STEPS[step];
		if (current === "language") {
			// Saving the language may restart the app (right-to-left switch), so store the next step first.
			AsyncStorage.setItem(STEP_KEY, String(step + 1))
				.catch(() => {})
				.finally(() => {
					if (translation === translateType.NO || !settings.appLanguage) setTranslate(TRANSLATION_FOR_LANGUAGE[language]);
					updateSettings({ appLanguage: language });
					setStep(step + 1);
				});
			return;
		}
		go(step + 1);
	};

	const finish = async () => {
		updateSettings({
			onboarded: true,
			examDate: noDate ? null : examDate,
			dailyGoal: goal,
			reminder: { ...settings.reminder, enabled: reminder },
		});
		if (reminder) {
			const ok = await scheduleDailyReminder(
				settings.reminder.hour,
				settings.reminder.minute,
				t("notification.title"),
				t("notification.body"),
			).catch(() => false);
			if (!ok) updateSettings({ reminder: { ...settings.reminder, enabled: false } });
		}
		AsyncStorage.removeItem(STEP_KEY).catch(() => {});
	};

	// Keeps what was chosen so far; everything else stays at its default and can be changed in Settings.
	const skip = () => {
		updateSettings({ onboarded: true, appLanguage: language });
		AsyncStorage.removeItem(STEP_KEY).catch(() => {});
	};

	const current = STEPS[step];
	const canContinue = current !== "date" || noDate || !!examDate;
	const stateLabel = germanStates.find((s) => s.value === state)?.label ?? "";

	const title: Record<(typeof STEPS)[number], StringKey> = {
		language: "onboarding.language.title",
		translation: "onboarding.translation.title",
		state: "onboarding.state.title",
		date: "onboarding.date.title",
		plan: "onboarding.plan.title",
		ready: "onboarding.ready.title",
	};

	return (
		<View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top + 12 }]}>
			<View style={styles.column}>
				<View style={styles.top}>
					<View style={styles.dots}>
						{STEPS.map((s, i) => (
							<View
								key={s}
								style={[styles.dot, { backgroundColor: i <= step ? colors.primary : colors.surfaceAlt }]}
							/>
						))}
					</View>
					<AppText variant="caption" tone="subtle">
						{t("onboarding.step", { n: step + 1, total: STEPS.length })}
					</AppText>
					{current !== "ready" ? (
						<Pressable
							onPress={skip}
							hitSlop={8}
							accessibilityRole="button"
							style={({ pressed }) => [styles.skip, { opacity: pressed ? 0.6 : 1 }]}
						>
							<AppText variant="caption" tone="primary">
								{t("onboarding.skip")}
							</AppText>
						</Pressable>
					) : null}
				</View>

				<ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
					{current === "language" && <BrandMark size={72} />}
					{current === "ready" && <BrandMark size={96} />}
					<AppText variant="title">{t(title[current])}</AppText>

					{current === "language" && (
						<>
							<AppText variant="body" tone="muted">
								{t("onboarding.language.body")}
							</AppText>
							<View style={styles.options}>
								{APP_LANGUAGES.map((l) => (
									<Option key={l.value} label={l.label} selected={language === l.value} onPress={() => setLanguage(l.value)} />
								))}
							</View>
						</>
					)}

					{current === "translation" && (
						<>
							<AppText variant="body" tone="muted">
								{t("onboarding.translation.body")}
							</AppText>
							<View style={styles.options}>
								<Option
									label={t("settings.translation.none")}
									hint={t("settings.translation.germanOnly")}
									selected={translation === translateType.NO}
									onPress={() => setTranslate(translateType.NO)}
								/>
								{TRANSLATIONS.map((o) => (
									<Option key={o.value} label={o.label} selected={translation === o.value} onPress={() => setTranslate(o.value)} />
								))}
							</View>
						</>
					)}

					{current === "state" && (
						<>
							<AppText variant="body" tone="muted">
								{t("onboarding.state.body")}
							</AppText>
							<View style={styles.options}>
								{germanStates.map((s) => (
									<Option key={s.value} label={s.label} selected={state === s.value} onPress={() => setState(s.value)} />
								))}
							</View>
						</>
					)}

					{current === "date" && (
						<>
							<AppText variant="body" tone="muted">
								{t("onboarding.date.body")}
							</AppText>
							<Card>
								<Calendar
									value={noDate ? null : examDate}
									onChange={(day) => {
										setExamDate(day);
										setNoDate(false);
									}}
									language={language}
									rtl={rtl}
								/>
							</Card>
							{examDate && !noDate && daysLeft !== null ? (
								<View style={[styles.datePill, { backgroundColor: colors.primarySoft }]}>
									<Ionicons name="calendar" size={18} color={colors.primaryText} />
									<AppText variant="bodyStrong" tone="primary">
										{t("onboarding.date.selected", { date: formatDay(examDate, language), days: daysLeft })}
									</AppText>
								</View>
							) : null}
							<Option
								label={t("onboarding.date.none")}
								selected={noDate}
								onPress={() => {
									setNoDate(true);
									setExamDate(null);
								}}
							/>
						</>
					)}

					{current === "plan" && (
						<>
							<AppText variant="body" tone="muted">
								{suggested ? t("onboarding.plan.body", { count: remaining }) : t("onboarding.plan.bodyNoDate")}
							</AppText>
							{suggested && daysLeft !== null ? (
								<View style={styles.planStats}>
									<Card style={styles.planStat}>
										<Ionicons name="calendar-outline" size={22} color={colors.primaryText} />
										<AppText variant="display">{daysLeft}</AppText>
										<AppText variant="caption" tone="muted">
											{t("onboarding.plan.days")}
										</AppText>
									</Card>
									<Card style={styles.planStat}>
										<Ionicons name="flame" size={22} color={colors.warning} />
										<AppText variant="display">{goal}</AppText>
										<AppText variant="caption" tone="muted">
											{t("onboarding.plan.perDay")}
										</AppText>
									</Card>
								</View>
							) : null}
							{suggested ? (
								<View style={[styles.note, { backgroundColor: colors.surfaceAlt }]}>
									<Ionicons name="school-outline" size={18} color={colors.textMuted} />
									<AppText variant="caption" tone="muted" style={styles.flex}>
										{t("onboarding.plan.mock")}
									</AppText>
								</View>
							) : null}
							<AppText variant="label" tone="muted">
								{t("onboarding.plan.adjust")}
							</AppText>
							<View style={styles.chips}>
								{goalOptions.map((n) => (
									<Chip
										key={n}
										label={t("goal.perDay", { count: n })}
										selected={goal === n}
										onPress={() => {
											setGoal(n);
											setGoalTouched(true);
										}}
									/>
								))}
							</View>
							{remindersSupported && (
								<Card style={styles.reminder}>
									<Ionicons name="notifications-outline" size={20} color={colors.primaryText} />
									<AppText variant="bodyStrong" style={styles.flex}>
										{t("onboarding.plan.reminder")}
									</AppText>
									<Toggle value={reminder} onValueChange={setReminder} />
								</Card>
							)}
						</>
					)}

					{current === "ready" && (
						<>
							<AppText variant="body" tone="muted">
								{t("onboarding.ready.body")}
							</AppText>
							<Card padded={false}>
								<SummaryRow
									icon="globe-outline"
									label={t("settings.appLanguage")}
									value={APP_LANGUAGES.find((l) => l.value === language)?.label ?? ""}
								/>
								<SummaryRow
									icon="language"
									label={t("settings.translation")}
									value={TRANSLATIONS.find((o) => o.value === translation)?.label ?? t("settings.translation.none")}
								/>
								<SummaryRow icon="location-outline" label={t("settings.state")} value={stateLabel} />
								<SummaryRow
									icon="calendar-outline"
									label={t("settings.examDate")}
									value={examDate && !noDate ? formatDay(examDate, language) : t("settings.examDate.none")}
								/>
								<SummaryRow icon="flame-outline" label={t("settings.goal")} value={t("goal.perDay", { count: goal })} last />
							</Card>
						</>
					)}
				</ScrollView>

				<View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
					{step > 0 ? (
						<Button variant="secondary" icon="chevron-back" onPress={() => go(step - 1)} accessibilityLabel={t("onboarding.back")} />
					) : null}
					<View style={styles.flex}>
						{current === "ready" ? (
							<Button label={t("onboarding.ready.start")} iconRight="arrow-forward" size="lg" onPress={finish} />
						) : (
							<Button
								label={t("onboarding.next")}
								iconRight="arrow-forward"
								size="lg"
								onPress={next}
								disabled={!canContinue}
							/>
						)}
					</View>
				</View>
			</View>
		</View>
	);
}

function SummaryRow({
	icon,
	label,
	value,
	last,
}: {
	icon: keyof typeof Ionicons.glyphMap;
	label: string;
	value: string;
	last?: boolean;
}) {
	const { colors } = useTheme();
	return (
		<View style={[styles.summaryRow, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}>
			<Ionicons name={icon} size={18} color={colors.textMuted} />
			<AppText variant="body" tone="muted" style={styles.flex}>
				{label}
			</AppText>
			<AppText variant="bodyStrong" numberOfLines={1} style={styles.summaryValue}>
				{value}
			</AppText>
		</View>
	);
}

const styles = StyleSheet.create({
	root: { flex: 1 },
	column: { flex: 1, width: "100%", maxWidth: MAX_CONTENT_WIDTH, alignSelf: "center" },
	flex: { flex: 1 },
	top: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 8 },
	dots: { flex: 1, flexDirection: "row", gap: 6 },
	dot: { flex: 1, height: 4, borderRadius: 2 },
	skip: { paddingVertical: 4, paddingHorizontal: 6 },
	content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 16 },
	options: { gap: 8 },
	option: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		minHeight: 56,
		paddingHorizontal: 16,
		paddingVertical: 12,
		borderRadius: Radius.md,
		borderWidth: 1.5,
	},
	datePill: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: Radius.md },
	planStats: { flexDirection: "row", gap: 12 },
	planStat: { flex: 1, alignItems: "center", gap: 4, paddingVertical: 20 },
	note: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: Radius.md },
	chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
	reminder: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
	summaryRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, minHeight: 52 },
	summaryValue: { maxWidth: "55%" },
	footer: { flexDirection: "row", gap: 10, paddingHorizontal: 20, paddingTop: 12 },
});
