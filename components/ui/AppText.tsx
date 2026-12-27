import React from "react";
import { StyleSheet, Text, TextProps } from "react-native";
import { Fonts } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { isRtl, useLanguage } from "@/i18n";

type Variant = "display" | "title" | "heading" | "body" | "bodyStrong" | "caption" | "label";
type Tone = "default" | "muted" | "subtle" | "primary" | "success" | "danger" | "warning" | "inverse";

export type AppTextProps = TextProps & { variant?: Variant; tone?: Tone };

export function AppText({ variant = "body", tone = "default", style, ...rest }: AppTextProps) {
	const { colors } = useTheme();
	const rtl = isRtl(useLanguage());
	const color = {
		default: colors.text,
		muted: colors.textMuted,
		subtle: colors.textSubtle,
		primary: colors.primaryText,
		success: colors.success,
		danger: colors.danger,
		warning: colors.warning,
		inverse: colors.onPrimary,
	}[tone];

	// Inter has no Arabic script; Persian/Arabic UI text uses the system font at the same weight.
	const scriptFont = rtl ? { fontFamily: undefined, fontWeight: WEIGHTS[variant] } : null;
	return <Text style={[styles[variant], { color }, style, scriptFont]} {...rest} />;
}

const WEIGHTS: Record<Variant, "400" | "500" | "600" | "700" | "800"> = {
	display: "800",
	title: "700",
	heading: "600",
	body: "400",
	bodyStrong: "600",
	caption: "500",
	label: "600",
};

const styles = StyleSheet.create({
	display: { fontFamily: Fonts.extrabold, fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
	title: { fontFamily: Fonts.bold, fontSize: 26, lineHeight: 32, letterSpacing: -0.5 },
	heading: { fontFamily: Fonts.semibold, fontSize: 18, lineHeight: 25, letterSpacing: -0.2 },
	body: { fontFamily: Fonts.regular, fontSize: 16, lineHeight: 23 },
	bodyStrong: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 23 },
	caption: { fontFamily: Fonts.medium, fontSize: 13, lineHeight: 18 },
	label: { fontFamily: Fonts.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.8, textTransform: "uppercase" },
});
