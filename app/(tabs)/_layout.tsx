import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { ColorValue, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Fonts } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useT } from "@/i18n";

type IconName = keyof typeof Ionicons.glyphMap;

const tabIcon =
	(name: IconName, focusedName: IconName) =>
	({ color, focused }: { color: ColorValue; focused: boolean }) => <TabIcon name={focused ? focusedName : name} color={color} focused={focused} />;

function TabIcon({ name, color, focused }: { name: IconName; color: ColorValue; focused: boolean }) {
	const { colors } = useTheme();
	return (
		<View style={[styles.iconPill, focused && { backgroundColor: colors.primarySoft }]}>
			<Ionicons name={name} size={22} color={color as string} />
		</View>
	);
}

export default function TabLayout() {
	const { colors } = useTheme();
	const t = useT();
	const insets = useSafeAreaInsets();

	return (
		<Tabs
			screenOptions={{
				headerShown: false,
				tabBarActiveTintColor: colors.primaryText,
				tabBarInactiveTintColor: colors.textSubtle,
				tabBarLabelStyle: styles.label,
				tabBarStyle: {
					backgroundColor: colors.surface,
					borderTopColor: colors.border,
					borderTopWidth: StyleSheet.hairlineWidth,
					height: 76 + insets.bottom,
					paddingTop: 8,
					paddingBottom: insets.bottom + 10,
				},
			}}
		>
			<Tabs.Screen name="index" options={{ title: t("tabs.learn"), tabBarIcon: tabIcon("book-outline", "book") }} />
			<Tabs.Screen
				name="list"
				options={{ title: t("tabs.progress"), tabBarIcon: tabIcon("stats-chart-outline", "stats-chart") }}
			/>
			<Tabs.Screen name="practice" options={{ title: t("tabs.exam"), tabBarIcon: tabIcon("school-outline", "school") }} />
			<Tabs.Screen
				name="settings"
				options={{ title: t("tabs.settings"), tabBarIcon: tabIcon("settings-outline", "settings") }}
			/>
			<Tabs.Screen
				name="aboutme"
				options={{ title: t("tabs.about"), tabBarIcon: tabIcon("information-circle-outline", "information-circle") }}
			/>
		</Tabs>
	);
}

const styles = StyleSheet.create({
	label: { fontFamily: Fonts.semibold, fontSize: 11, lineHeight: 16, marginTop: 2 },
	iconPill: { width: 52, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
});
