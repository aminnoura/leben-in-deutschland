import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { Fonts, Radius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { AppText } from "./AppText";
import { isRtl, useLanguage } from "@/i18n";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "success";

type ButtonProps = {
	label?: string;
	onPress?: () => void;
	variant?: Variant;
	icon?: keyof typeof Ionicons.glyphMap;
	iconRight?: keyof typeof Ionicons.glyphMap;
	disabled?: boolean;
	size?: "md" | "lg";
	style?: StyleProp<ViewStyle>;
	accessibilityLabel?: string;
};

export function Button({
	label,
	onPress,
	variant = "primary",
	icon,
	iconRight,
	disabled,
	size = "md",
	style,
	accessibilityLabel,
}: ButtonProps) {
	const { colors } = useTheme();
	// Directional icons point the other way in right-to-left languages.
	const rtl = isRtl(useLanguage());
	const iconStyle = (name?: string) => (rtl && name && /arrow|chevron/.test(name) ? styles.flip : undefined);
	const palette = {
		primary: { bg: colors.primary, fg: colors.onPrimary },
		success: { bg: colors.success, fg: "#FFFFFF" },
		danger: { bg: colors.danger, fg: "#FFFFFF" },
		secondary: { bg: colors.surfaceAlt, fg: colors.text },
		ghost: { bg: "transparent", fg: colors.primaryText },
	}[variant];

	return (
		<Pressable
			onPress={onPress}
			disabled={disabled}
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel ?? label}
			style={({ pressed }) => [
				styles.base,
				size === "lg" ? styles.lg : styles.md,
				!label && styles.iconOnly,
				{ backgroundColor: palette.bg, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 },
				{ transform: [{ scale: pressed && !disabled ? 0.98 : 1 }] },
				style,
			]}
		>
			<View style={styles.row}>
				{icon ? <Ionicons name={icon} size={20} color={palette.fg} style={iconStyle(icon)} /> : null}
				{label ? (
					<AppText variant="bodyStrong" style={[styles.label, { color: palette.fg }]} numberOfLines={1}>
						{label}
					</AppText>
				) : null}
				{iconRight ? <Ionicons name={iconRight} size={20} color={palette.fg} style={iconStyle(iconRight)} /> : null}
			</View>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	base: { borderRadius: Radius.md, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
	md: { minHeight: 48 },
	lg: { minHeight: 56, borderRadius: Radius.lg },
	iconOnly: { paddingHorizontal: 0, width: 48 },
	row: { flexDirection: "row", alignItems: "center", gap: 8 },
	label: { fontFamily: Fonts.semibold },
	flip: { transform: [{ scaleX: -1 }] },
});
