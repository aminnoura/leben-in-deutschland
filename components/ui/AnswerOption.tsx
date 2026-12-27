import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { Fonts, Radius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { AppText } from "./AppText";

export type AnswerState = "idle" | "selected" | "correct" | "wrong";

type AnswerOptionProps = {
	index: number;
	text: string;
	translation?: string;
	rtl?: boolean;
	state: AnswerState;
	onPress?: () => void;
	disabled?: boolean;
	/** Extra control rendered at the end of the row (e.g. "suggest translation"). */
	accessory?: React.ReactNode;
};

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function AnswerOption({ index, text, translation, rtl, state, onPress, disabled, accessory }: AnswerOptionProps) {
	const { colors } = useTheme();

	const look = {
		idle: { bg: colors.surface, border: colors.border, badgeBg: colors.surfaceAlt, badgeFg: colors.textMuted },
		selected: { bg: colors.primarySoft, border: colors.primary, badgeBg: colors.primary, badgeFg: colors.onPrimary },
		correct: { bg: colors.successSoft, border: colors.success, badgeBg: colors.success, badgeFg: "#FFFFFF" },
		wrong: { bg: colors.dangerSoft, border: colors.danger, badgeBg: colors.danger, badgeFg: "#FFFFFF" },
	}[state];

	const icon = state === "correct" ? "checkmark" : state === "wrong" ? "close" : null;

	return (
		<Pressable
			disabled={disabled}
			onPress={() => {
				if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
				onPress?.();
			}}
			accessibilityRole="button"
			accessibilityState={{ selected: state !== "idle", disabled }}
			style={({ pressed }) => [
				styles.option,
				{ backgroundColor: look.bg, borderColor: look.border },
				pressed && !disabled && { transform: [{ scale: 0.985 }], opacity: 0.92 },
			]}
		>
			<View style={[styles.badge, { backgroundColor: look.badgeBg }]}>
				{icon ? (
					<Ionicons name={icon} size={18} color={look.badgeFg} />
				) : (
					<AppText variant="caption" style={[styles.badgeText, { color: look.badgeFg }]}>
						{LETTERS[index]}
					</AppText>
				)}
			</View>
			<View style={styles.texts}>
				<AppText variant="body" style={styles.answer}>
					{text}
				</AppText>
				{translation ? (
					<AppText
						variant="caption"
						tone="muted"
						style={[styles.translation, rtl && styles.rtl]}
					>
						{translation}
					</AppText>
				) : null}
			</View>
			{accessory}
		</Pressable>
	);
}

const styles = StyleSheet.create({
	option: {
		flexDirection: "row",
		alignItems: "center",
		gap: 14,
		borderWidth: 1.5,
		borderRadius: Radius.md,
		paddingVertical: 14,
		paddingHorizontal: 14,
		minHeight: 60,
	},
	badge: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
	badgeText: { fontFamily: Fonts.bold, fontSize: 14 },
	texts: { flex: 1, gap: 4 },
	answer: { fontSize: 15.5, lineHeight: 22 },
	// System font: Inter has no Arabic/Persian glyphs.
	translation: { fontFamily: undefined, fontSize: 13.5, lineHeight: 19 },
	rtl: { textAlign: "right", writingDirection: "rtl" },
});
