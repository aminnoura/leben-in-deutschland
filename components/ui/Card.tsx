import React from "react";
import { StyleProp, View, ViewProps, ViewStyle } from "react-native";
import { Radius, shadow } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";

type CardProps = ViewProps & { padded?: boolean; style?: StyleProp<ViewStyle> };

export function Card({ padded = true, style, ...rest }: CardProps) {
	const { colors, scheme } = useTheme();
	return (
		<View
			style={[
				{
					backgroundColor: colors.surface,
					borderRadius: Radius.lg,
					borderWidth: scheme === "dark" ? 1 : 0,
					borderColor: colors.border,
					padding: padded ? 20 : 0,
				},
				scheme === "light" && shadow(colors.shadow, 3),
				style,
			]}
			{...rest}
		/>
	);
}
