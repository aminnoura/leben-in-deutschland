import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Radius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { AppText } from "./AppText";

type ChipProps = {
	label: string;
	selected?: boolean;
	onPress?: () => void;
	count?: number;
	/** Small colour dot shown before the label. */
	dot?: string;
	icon?: keyof typeof Ionicons.glyphMap;
};

export function Chip({ label, selected, onPress, count, dot, icon }: ChipProps) {
	const { colors } = useTheme();
	const fg = selected ? colors.onPrimary : colors.text;

	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityState={{ selected }}
			style={({ pressed }) => [
				styles.chip,
				{
					backgroundColor: selected ? colors.primary : colors.surface,
					borderColor: selected ? colors.primary : colors.border,
					opacity: pressed ? 0.85 : 1,
				},
			]}
		>
			{dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
			{icon ? <Ionicons name={icon} size={16} color={fg} /> : null}
			<AppText variant="caption" style={{ color: fg }}>
				{label}
			</AppText>
			{count !== undefined ? (
				<View
					style={[
						styles.count,
						{ backgroundColor: selected ? "rgba(255,255,255,0.22)" : colors.surfaceAlt },
					]}
				>
					<AppText variant="caption" style={[styles.countText, { color: fg }]}>
						{count}
					</AppText>
				</View>
			) : null}
		</Pressable>
	);
}

const styles = StyleSheet.create({
	chip: {
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		height: 36,
		paddingHorizontal: 14,
		borderRadius: Radius.pill,
		borderWidth: 1,
	},
	dot: { width: 8, height: 8, borderRadius: 4 },
	count: { borderRadius: Radius.pill, paddingHorizontal: 7, minWidth: 22, alignItems: "center" },
	countText: { fontSize: 12 },
});
