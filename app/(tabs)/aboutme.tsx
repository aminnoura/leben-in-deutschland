import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { Brand, Fonts } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { BrandMark } from "@/components/brand/BrandMark";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { useT } from "@/i18n";

type IconName = keyof typeof Ionicons.glyphMap;

function InfoCard({ icon, title, children }: { icon: IconName; title: string; children: React.ReactNode }) {
	const { colors } = useTheme();
	return (
		<Card style={styles.infoCard}>
			<View style={styles.infoHeader}>
				<View style={[styles.infoIcon, { backgroundColor: colors.primarySoft }]}>
					<Ionicons name={icon} size={18} color={colors.primaryText} />
				</View>
				<AppText variant="heading">{title}</AppText>
			</View>
			{children}
		</Card>
	);
}

export default function TabTwoScreen() {
	const { colors } = useTheme();
	const t = useT();
	const openBamf = () => Linking.openURL("https://www.bamf.de");

	return (
		<Screen title={t("about.title")} subtitle={t("about.subtitle")}>
			<Card style={[styles.hero, { backgroundColor: Brand.navy }]}>
				<BrandMark size={64} />
				<View style={styles.flex}>
					<AppText variant="heading" tone="inverse">
						Leben in Deutschland
					</AppText>
					<AppText variant="caption" style={styles.heroSub}>
						{t("about.tagline")}
					</AppText>
				</View>
			</Card>

			<Card style={styles.profile}>
				<View style={[styles.avatar, { backgroundColor: colors.primary }]}>
					<AppText variant="heading" tone="inverse" style={styles.avatarText}>
						AN
					</AppText>
				</View>
				<View style={styles.flex}>
					<AppText variant="heading">Amin Noura</AppText>
					<AppText variant="caption" tone="muted">
						{t("about.role")}
					</AppText>
				</View>
			</Card>

			<InfoCard icon="person-outline" title={t("about.me")}>
				<AppText variant="body" tone="muted">
					{t("about.me.body")}
				</AppText>
			</InfoCard>

			<InfoCard icon="phone-portrait-outline" title={t("about.app")}>
				<AppText variant="body" tone="muted">
					{t("about.app.body")}
				</AppText>
			</InfoCard>

			<InfoCard icon="shield-checkmark-outline" title={t("about.privacy")}>
				<AppText variant="body" tone="muted">
					{t("about.privacy.body")}
				</AppText>
			</InfoCard>

			<Card style={[styles.notice, { backgroundColor: colors.warningSoft }]}>
				<View style={styles.infoHeader}>
					<Ionicons name="alert-circle" size={22} color={colors.warning} />
					<AppText variant="heading">{t("about.notOfficial")}</AppText>
				</View>
				<AppText variant="body" tone="muted">
					{t("about.notOfficial.body")}
				</AppText>
				<Pressable
					onPress={openBamf}
					style={({ pressed }) => [styles.link, { backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1 }]}
				>
					<AppText variant="bodyStrong" tone="primary" style={styles.flex}>
						www.bamf.de
					</AppText>
					<Ionicons name="open-outline" size={18} color={colors.primaryText} />
				</Pressable>
			</Card>
		</Screen>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	hero: { flexDirection: "row", alignItems: "center", gap: 16, borderWidth: 0 },
	heroSub: { color: "rgba(255,255,255,0.7)", marginTop: 2 },
	profile: { flexDirection: "row", alignItems: "center", gap: 14 },
	avatar: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
	avatarText: { fontFamily: Fonts.bold },
	infoCard: { gap: 12 },
	infoHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
	infoIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
	notice: { gap: 12, borderWidth: 0 },
	link: { flexDirection: "row", alignItems: "center", gap: 8, padding: 14, borderRadius: 12 },
});
