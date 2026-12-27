import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Fonts, Radius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { dayKey } from "@/state/study";
import { parseDay } from "@/utils/plan";
import { AppText } from "./AppText";

type CalendarProps = {
	/** Selected day as "YYYY-MM-DD". */
	value: string | null;
	onChange: (day: string) => void;
	/** BCP-47 language for month and weekday names. */
	language: string;
	rtl?: boolean;
};

/** A month grid (weeks start on Monday); days before today can't be picked. */
export function Calendar({ value, onChange, language, rtl }: CalendarProps) {
	const { colors } = useTheme();
	const today = dayKey();
	const initial = value ? parseDay(value) : new Date();
	const [month, setMonth] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));

	const title = useMemo(() => {
		try {
			return new Intl.DateTimeFormat(language, { month: "long", year: "numeric" }).format(month);
		} catch {
			return `${month.getMonth() + 1}/${month.getFullYear()}`;
		}
	}, [month, language]);

	const weekdays = useMemo(() => {
		const monday = new Date(2024, 0, 1); // a Monday
		return Array.from({ length: 7 }, (_, i) => {
			const d = new Date(monday);
			d.setDate(monday.getDate() + i);
			try {
				return new Intl.DateTimeFormat(language, { weekday: "narrow" }).format(d);
			} catch {
				return "MTWTFSS"[i];
			}
		});
	}, [language]);

	const cells = useMemo(() => {
		const offset = (month.getDay() + 6) % 7; // Monday = 0
		const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
		return [
			...Array.from({ length: offset }, () => null),
			...Array.from({ length: days }, (_, i) => dayKey(new Date(month.getFullYear(), month.getMonth(), i + 1))),
		];
	}, [month]);

	const isCurrentMonth = month.getFullYear() === new Date().getFullYear() && month.getMonth() === new Date().getMonth();
	const shift = (delta: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));

	return (
		<View style={styles.root}>
			<View style={styles.header}>
				<Pressable
					onPress={() => shift(-1)}
					disabled={isCurrentMonth}
					accessibilityRole="button"
					accessibilityLabel="Previous month"
					style={[styles.nav, { backgroundColor: colors.surfaceAlt, opacity: isCurrentMonth ? 0.35 : 1 }]}
				>
					<Ionicons name={rtl ? "chevron-forward" : "chevron-back"} size={18} color={colors.text} />
				</Pressable>
				<AppText variant="bodyStrong" style={styles.title}>
					{title}
				</AppText>
				<Pressable
					onPress={() => shift(1)}
					accessibilityRole="button"
					accessibilityLabel="Next month"
					style={[styles.nav, { backgroundColor: colors.surfaceAlt }]}
				>
					<Ionicons name={rtl ? "chevron-back" : "chevron-forward"} size={18} color={colors.text} />
				</Pressable>
			</View>
			<View style={styles.grid}>
				{weekdays.map((w, i) => (
					<View key={`w${i}`} style={styles.cell}>
						<AppText variant="caption" tone="subtle">
							{w}
						</AppText>
					</View>
				))}
				{cells.map((day, i) => {
					if (!day) return <View key={`e${i}`} style={styles.cell} />;
					const past = day < today;
					const selected = day === value;
					return (
						<View key={day} style={styles.cell}>
							<Pressable
								onPress={() => onChange(day)}
								disabled={past}
								accessibilityRole="button"
								accessibilityState={{ selected, disabled: past }}
								style={[
									styles.day,
									selected && { backgroundColor: colors.primary },
									day === today && !selected && { borderWidth: 1, borderColor: colors.border },
								]}
							>
								<AppText
									variant="body"
									style={[
										styles.dayText,
										{ color: selected ? colors.onPrimary : past ? colors.textSubtle : colors.text },
										past && styles.past,
									]}
								>
									{Number(day.slice(8))}
								</AppText>
							</Pressable>
						</View>
					);
				})}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	root: { gap: 8 },
	header: { flexDirection: "row", alignItems: "center", gap: 8 },
	title: { flex: 1, textAlign: "center", textTransform: "capitalize" },
	nav: { width: 36, height: 36, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center" },
	grid: { flexDirection: "row", flexWrap: "wrap" },
	cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: "center", justifyContent: "center", padding: 2 },
	day: { width: "100%", height: "100%", maxWidth: 44, maxHeight: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
	dayText: { fontFamily: Fonts.medium, fontSize: 15 },
	past: { opacity: 0.5 },
});
