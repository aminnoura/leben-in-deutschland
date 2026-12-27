import { Stack, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import React from "react";

import { useTheme } from "@/hooks/useTheme";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n";

export default function NotFoundScreen() {
	const { colors } = useTheme();
	const router = useRouter();
	const t = useT();
	return (
		<>
			<Stack.Screen options={{ title: "Oops!" }} />
			<View style={[styles.container, { backgroundColor: colors.background }]}>
				<AppText variant="title">{t("notFound.title")}</AppText>
				<Button label={t("notFound.home")} onPress={() => router.replace("/")} />
			</View>
		</>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		alignItems: "center",
		justifyContent: "center",
		padding: 20,
		gap: 20,
	},
});
