import React from "react";
import { ScrollView, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MAX_CONTENT_WIDTH } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { AppText } from "./AppText";

type ScreenProps = {
	title?: string;
	subtitle?: string;
	right?: React.ReactNode;
	/** Rendered between the header and the content, outside the scroll view. */
	toolbar?: React.ReactNode;
	/** Pinned below the scrolling content. */
	footer?: React.ReactNode;
	scroll?: boolean;
	contentStyle?: StyleProp<ViewStyle>;
	children: React.ReactNode;
};

export function Screen({ title, subtitle, right, toolbar, footer, scroll = true, contentStyle, children }: ScreenProps) {
	const { colors } = useTheme();
	const insets = useSafeAreaInsets();

	const body = scroll ? (
		<ScrollView
			style={styles.flex}
			contentContainerStyle={[styles.content, contentStyle]}
			showsVerticalScrollIndicator={false}
			keyboardShouldPersistTaps="handled"
		>
			{children}
		</ScrollView>
	) : (
		<View style={[styles.flex, styles.content, contentStyle]}>{children}</View>
	);

	return (
		<View style={[styles.flex, { backgroundColor: colors.background, paddingTop: insets.top }]}>
			<View style={styles.column}>
				{title ? (
					<View style={styles.header}>
						<View style={styles.flex}>
							<AppText variant="title">{title}</AppText>
							{subtitle ? (
								<AppText variant="caption" tone="muted" style={styles.subtitle}>
									{subtitle}
								</AppText>
							) : null}
						</View>
						{right}
					</View>
				) : null}
				{toolbar}
				{body}
				{footer}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	column: { flex: 1, width: "100%", maxWidth: MAX_CONTENT_WIDTH, alignSelf: "center" },
	header: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		paddingHorizontal: 20,
		paddingTop: 12,
		paddingBottom: 12,
	},
	subtitle: { marginTop: 2 },
	content: { paddingHorizontal: 20, paddingBottom: 32, gap: 16 },
});
