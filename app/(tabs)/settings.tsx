import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { useNavigation } from "expo-router";
import React, { useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, View } from "react-native";
import { useCopilot } from "react-native-copilot";

import { useAppContext } from "@/state/appContext";
import { germanStates } from "@/assets/js/helper";
import { translateType } from "@/constants/Types";
import { Radius } from "@/constants/theme";
import { ThemePreference, useTheme, useThemePreference } from "@/hooks/useTheme";
import { APP_LANGUAGES, isRtl, StringKey, translate as tr, useLanguage, useT } from "@/i18n";
import { AppLanguage, StudySettings, useStudy } from "@/state/study";
import { exportProgress, pickBackup, restoreBackup } from "@/utils/backup";
import { confirm } from "@/utils/confirm";
import { cancelDailyReminder, remindersSupported, scheduleDailyReminder } from "@/utils/reminders";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { Toggle } from "@/components/ui/Toggle";
import { SelectSheet } from "@/components/ui/Sheet";
import { ExamDateSheet } from "@/components/ExamDateSheet";
import { formatDay } from "@/utils/plan";

// Question translations, shown in their own language so everyone can find theirs.
const TRANSLATIONS = [
	{ label: "English", value: "EN" },
	{ label: "فارسی", value: "PE" },
	{ label: "العربية", value: "AR" },
	{ label: "Türkçe", value: "TR" },
	{ label: "Русский", value: "RU" },
	{ label: "Українська", value: "UK" },
];
const GOALS = [5, 10, 20, 30];
const REMINDER_HOURS = [7, 8, 9, 12, 17, 18, 19, 20, 21, 22];

type IconName = keyof typeof Ionicons.glyphMap;
type SheetName = "state" | "translation" | "appLanguage" | "goal" | "reminderTime" | "examDate";

const formatTime = (hour: number, minute: number) => `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

function Row({
	icon,
	iconColor,
	title,
	value,
	onPress,
	right,
	destructive,
	last,
}: {
	icon: IconName;
	iconColor: string;
	title: string;
	value?: string;
	onPress?: () => void;
	right?: React.ReactNode;
	destructive?: boolean;
	last?: boolean;
}) {
	const { colors } = useTheme();
	const rtl = isRtl(useLanguage());
	return (
		<Pressable
			onPress={onPress}
			disabled={!onPress}
			style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceAlt }]}
		>
			<View style={[styles.rowIcon, { backgroundColor: iconColor }]}>
				<Ionicons name={icon} size={18} color="#FFFFFF" />
			</View>
			<View style={[styles.rowBody, !last && { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
				<AppText variant="body" tone={destructive ? "danger" : "default"} style={styles.flex}>
					{title}
				</AppText>
				{value ? (
					<AppText variant="body" tone="muted" numberOfLines={1} style={styles.rowValue}>
						{value}
					</AppText>
				) : null}
				{right ?? (onPress && !destructive ? <Ionicons name={rtl ? "chevron-back" : "chevron-forward"} size={18} color={colors.textSubtle} /> : null)}
			</View>
		</Pressable>
	);
}

function Section({ title, footer, children }: { title: string; footer?: string; children: React.ReactNode }) {
	return (
		<View style={styles.section}>
			<AppText variant="label" tone="muted" style={styles.sectionTitle}>
				{title}
			</AppText>
			<Card padded={false} style={styles.sectionCard}>
				{children}
			</Card>
			{footer ? (
				<AppText variant="caption" tone="subtle" style={styles.sectionFooter}>
					{footer}
				</AppText>
			) : null}
		</View>
	);
}

const THEME_OPTIONS: { value: ThemePreference; label: StringKey; icon: IconName }[] = [
	{ value: "system", label: "settings.theme.system", icon: "phone-portrait-outline" },
	{ value: "light", label: "settings.theme.light", icon: "sunny-outline" },
	{ value: "dark", label: "settings.theme.dark", icon: "moon-outline" },
];

function ThemePicker() {
	const { colors } = useTheme();
	const t = useT();
	const { preference, setPreference } = useThemePreference();
	return (
		<View style={[styles.segmented, { backgroundColor: colors.surfaceAlt }]}>
			{THEME_OPTIONS.map((opt) => {
				const selected = preference === opt.value;
				return (
					<Pressable
						key={opt.value}
						onPress={() => setPreference(opt.value)}
						accessibilityRole="button"
						accessibilityState={{ selected }}
						style={[styles.segment, selected && { backgroundColor: colors.surface }]}
					>
						<Ionicons name={opt.icon} size={18} color={selected ? colors.primaryText : colors.textMuted} />
						<AppText variant="caption" tone={selected ? "primary" : "muted"}>
							{t(opt.label)}
						</AppText>
					</Pressable>
				);
			})}
		</View>
	);
}

const SettingsScreen = () => {
	const { state, setState, translate, setTranslate, hideRightAnswer, setHideRightAnswer, setUserAnswers } =
		useAppContext();
	const { colors } = useTheme();
	const t = useT();
	const language = useLanguage();
	const { settings, updateSettings } = useStudy();
	const [sheet, setSheet] = useState<SheetName | null>(null);
	const navigation = useNavigation();
	const { start } = useCopilot();
	const { reminder } = settings;

	const notify = (message: string) => (Platform.OS === "web" ? window.alert(message) : Alert.alert(message));

	const replayTour = () => {
		// @ts-ignore
		navigation.navigate("index");
		setTimeout(() => start(), 500);
	};

	const applyReminder = async (next: StudySettings["reminder"]) => {
		if (next.enabled) {
			const ok = await scheduleDailyReminder(next.hour, next.minute, t("notification.title"), t("notification.body"));
			if (!ok) {
				updateSettings({ reminder: { ...next, enabled: false } });
				notify(t("settings.notificationsDenied"));
				return;
			}
		} else {
			await cancelDailyReminder();
		}
		updateSettings({ reminder: next });
	};

	const stateLabel = germanStates.find((s) => s.value === state)?.label ?? "—";
	const translationLabel = TRANSLATIONS.find((l) => l.value === translate)?.label ?? t("settings.translation.none");
	const languageLabel = APP_LANGUAGES.find((l) => l.value === language)?.label ?? "English";

	const confirmResetAnswers = () =>
		confirm(t("settings.reset.title"), t("settings.reset.body"), t("settings.reset.button"), () =>
			setUserAnswers(new Array(320).fill(-1)),
			t("common.cancel"),
		);

	const doExport = async () => {
		try {
			await exportProgress();
		} catch {
			notify(t("settings.export.failed"));
		}
	};

	const doImport = async () => {
		try {
			const backup = await pickBackup();
			if (!backup) return;
			confirm(t("settings.import.title"), t("settings.import.body"), t("settings.import.button"), () => {
				restoreBackup(backup).catch(() => notify(t("settings.import.invalid")));
			}, t("common.cancel"));
		} catch {
			notify(t("settings.import.invalid"));
		}
	};

	return (
		<Screen title={t("settings.title")} subtitle={t("settings.subtitle")}>
			<Section title={t("settings.appearance")} footer={t("settings.appearance.footer")}>
				<ThemePicker />
			</Section>

			<Section title={t("settings.language")} footer={t("settings.appLanguage.footer")}>
				<Row
					icon="globe-outline"
					iconColor="#0EA5E9"
					title={t("settings.appLanguage")}
					value={languageLabel}
					onPress={() => setSheet("appLanguage")}
				/>
				<Row
					icon="language"
					iconColor="#8B5CF6"
					title={t("settings.translation")}
					value={translationLabel}
					onPress={() => setSheet("translation")}
					last
				/>
			</Section>

			<Section title={t("settings.exam")} footer={t("settings.exam.footer")}>
				<Row
					icon="location"
					iconColor="#3149D6"
					title={t("settings.state")}
					value={stateLabel}
					onPress={() => setSheet("state")}
				/>
				<Row
					icon="calendar"
					iconColor="#F97316"
					title={t("settings.examDate")}
					value={settings.examDate ? formatDay(settings.examDate, language) : t("settings.examDate.none")}
					onPress={() => setSheet("examDate")}
					last
				/>
			</Section>

			<Section title={t("settings.learning")} footer={t("settings.learning.footer")}>
				<Row
					icon="bulb"
					iconColor="#F59E0B"
					title={t("settings.reveal")}
					right={<Toggle value={!hideRightAnswer} onValueChange={(v) => setHideRightAnswer(!v)} />}
				/>
				<Row
					icon="flag"
					iconColor="#EF4444"
					title={t("settings.goal")}
					value={String(settings.dailyGoal)}
					onPress={() => setSheet("goal")}
					last={!remindersSupported}
				/>
				{remindersSupported && (
					<Row
						icon="notifications"
						iconColor="#10B981"
						title={t("settings.reminder")}
						right={<Toggle value={reminder.enabled} onValueChange={(enabled) => applyReminder({ ...reminder, enabled })} />}
						last={!reminder.enabled}
					/>
				)}
				{remindersSupported && reminder.enabled && (
					<Row
						icon="time"
						iconColor="#64748B"
						title={t("settings.reminderTime")}
						value={formatTime(reminder.hour, reminder.minute)}
						onPress={() => setSheet("reminderTime")}
						last
					/>
				)}
			</Section>
			{remindersSupported && (
				<AppText variant="caption" tone="subtle" style={styles.looseFooter}>
					{t("settings.goal.footer")}
				</AppText>
			)}

			<Section title={t("settings.data")} footer={t("settings.data.footer")}>
				{Platform.OS !== "web" && (
					<Row icon="compass" iconColor="#10B981" title={t("settings.tour")} onPress={replayTour} />
				)}
				<Row icon="sparkles" iconColor="#0EA5E9" title={t("settings.setup")} onPress={() => updateSettings({ onboarded: false })} />
				<Row icon="download-outline" iconColor="#3149D6" title={t("settings.export")} onPress={doExport} />
				<Row icon="push-outline" iconColor="#8B5CF6" title={t("settings.import")} onPress={doImport} />
				<Row icon="trash" iconColor={colors.danger} title={t("settings.reset")} onPress={confirmResetAnswers} destructive last />
			</Section>

			<AppText variant="caption" tone="subtle" style={styles.version}>
				{t("settings.version", { version: Constants.expoConfig?.version ?? "—" })}
			</AppText>

			<ExamDateSheet visible={sheet === "examDate"} onClose={() => setSheet(null)} />
			<SelectSheet
				visible={sheet === "state"}
				onClose={() => setSheet(null)}
				title={t("settings.state")}
				subtitle={t("settings.state.subtitle")}
				options={germanStates.map((s) => ({ label: s.label, value: s.value }))}
				value={state}
				onSelect={setState}
			/>
			<SelectSheet
				visible={sheet === "translation"}
				onClose={() => setSheet(null)}
				title={t("settings.translation")}
				subtitle={t("settings.translation.subtitle")}
				options={[
					{ label: t("settings.translation.none"), value: "NO", hint: t("settings.translation.germanOnly") },
					...TRANSLATIONS,
				]}
				value={translate}
				onSelect={(v) => setTranslate(v as translateType)}
			/>
			<SelectSheet
				visible={sheet === "appLanguage"}
				onClose={() => setSheet(null)}
				title={t("settings.appLanguage")}
				subtitle={t("settings.appLanguage.footer")}
				options={APP_LANGUAGES}
				value={language}
				onSelect={(v) => {
					const next = v as AppLanguage;
					updateSettings({ appLanguage: next });
					// Keep the reminder text in the newly chosen language.
					if (reminder.enabled) {
						scheduleDailyReminder(
							reminder.hour,
							reminder.minute,
							tr(next, "notification.title"),
							tr(next, "notification.body"),
						).catch(() => {});
					}
				}}
			/>
			<SelectSheet
				visible={sheet === "goal"}
				onClose={() => setSheet(null)}
				title={t("settings.goal")}
				subtitle={t("goal.subtitle")}
				options={GOALS.map((n) => ({ label: t("goal.perDay", { count: n }), value: String(n) }))}
				value={String(settings.dailyGoal)}
				onSelect={(v) => updateSettings({ dailyGoal: Number(v) })}
			/>
			<SelectSheet
				visible={sheet === "reminderTime"}
				onClose={() => setSheet(null)}
				title={t("settings.reminderTime")}
				options={REMINDER_HOURS.map((h) => ({ label: formatTime(h, 0), value: String(h) }))}
				value={String(reminder.hour)}
				onSelect={(v) => applyReminder({ ...reminder, hour: Number(v), minute: 0 })}
			/>
		</Screen>
	);
};

const styles = StyleSheet.create({
	flex: { flex: 1 },
	section: { gap: 8 },
	sectionTitle: { marginLeft: 4 },
	sectionCard: { overflow: "hidden" },
	sectionFooter: { marginHorizontal: 4 },
	looseFooter: { marginHorizontal: 4, marginTop: -8 },
	row: { flexDirection: "row", alignItems: "center", paddingLeft: 16, gap: 14 },
	rowIcon: { width: 30, height: 30, borderRadius: 8, alignItems: "center", justifyContent: "center" },
	rowBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 56, paddingRight: 16 },
	rowValue: { maxWidth: "50%" },
	version: { textAlign: "center", marginTop: 8 },
	segmented: { flexDirection: "row", margin: 8, padding: 4, borderRadius: Radius.md, gap: 4 },
	segment: {
		flex: 1,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: 6,
		height: 40,
		borderRadius: Radius.sm,
	},
});

export default SettingsScreen;
