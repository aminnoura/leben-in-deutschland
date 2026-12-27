import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MAX_CONTENT_WIDTH, Radius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { AppText } from "./AppText";
import { useT } from "@/i18n";

type SheetProps = {
	visible: boolean;
	onClose: () => void;
	title: string;
	subtitle?: string;
	children: React.ReactNode;
};

export function Sheet({ visible, onClose, title, subtitle, children }: SheetProps) {
	const { colors } = useTheme();
	const t = useT();
	const insets = useSafeAreaInsets();
	const { height } = useWindowDimensions();

	return (
		<Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
			<View style={styles.root}>
				<Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} onPress={onClose} />
				<KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.avoider}>
					<View
						style={[
							styles.sheet,
							{ backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 16) + 8, maxHeight: height * 0.85 },
						]}
					>
						<View style={[styles.grabber, { backgroundColor: colors.border }]} />
						<View style={styles.header}>
							<View style={styles.flex}>
								<AppText variant="heading">{title}</AppText>
								{subtitle ? (
									<AppText variant="caption" tone="muted">
										{subtitle}
									</AppText>
								) : null}
							</View>
							<Pressable
								onPress={onClose}
								hitSlop={10}
								accessibilityLabel={t("common.close")}
								style={[styles.close, { backgroundColor: colors.surfaceAlt }]}
							>
								<Ionicons name="close" size={18} color={colors.textMuted} />
							</Pressable>
						</View>
						<ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
							{children}
						</ScrollView>
					</View>
				</KeyboardAvoidingView>
			</View>
		</Modal>
	);
}

type Option = { label: string; value: string; hint?: string };

/** A sheet listing options with a check mark on the selected one. */
export function SelectSheet({
	visible,
	onClose,
	title,
	subtitle,
	options,
	value,
	onSelect,
}: Omit<SheetProps, "children"> & { options: Option[]; value: string; onSelect: (value: string) => void }) {
	const { colors } = useTheme();
	return (
		<Sheet visible={visible} onClose={onClose} title={title} subtitle={subtitle}>
			{options.map((opt) => {
				const selected = opt.value === value;
				return (
					<Pressable
						key={opt.value}
						onPress={() => {
							onSelect(opt.value);
							onClose();
						}}
						style={({ pressed }) => [
							styles.option,
							{ backgroundColor: selected ? colors.primarySoft : pressed ? colors.surfaceAlt : "transparent" },
						]}
					>
						<View style={styles.flex}>
							<AppText variant={selected ? "bodyStrong" : "body"} tone={selected ? "primary" : "default"}>
								{opt.label}
							</AppText>
							{opt.hint ? (
								<AppText variant="caption" tone="subtle">
									{opt.hint}
								</AppText>
							) : null}
						</View>
						{selected ? <Ionicons name="checkmark-circle" size={22} color={colors.primaryText} /> : null}
					</Pressable>
				);
			})}
		</Sheet>
	);
}

const styles = StyleSheet.create({
	root: { flex: 1, justifyContent: "flex-end" },
	avoider: { width: "100%", maxWidth: MAX_CONTENT_WIDTH, alignSelf: "center" },
	sheet: {
		borderTopLeftRadius: Radius.xl,
		borderTopRightRadius: Radius.xl,
		paddingHorizontal: 20,
		paddingTop: 10,
	},
	grabber: { width: 40, height: 5, borderRadius: 3, alignSelf: "center", marginBottom: 12 },
	header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
	close: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
	body: { flexGrow: 0 },
	option: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		paddingVertical: 14,
		paddingHorizontal: 14,
		borderRadius: Radius.md,
		marginBottom: 2,
	},
	flex: { flex: 1 },
});
