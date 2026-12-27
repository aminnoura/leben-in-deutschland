import React from "react";
import { StyleSheet, View } from "react-native";
import { isRtl, useLanguage, useT } from "@/i18n";
import { useStudy } from "@/state/study";
import { Button } from "@/components/ui/Button";
import { Calendar } from "@/components/ui/Calendar";
import { Sheet } from "@/components/ui/Sheet";

/** Pick or clear the exam date. */
export function ExamDateSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
	const t = useT();
	const language = useLanguage();
	const { settings, updateSettings } = useStudy();

	return (
		<Sheet visible={visible} onClose={onClose} title={t("settings.examDate")} subtitle={t("settings.examDate.subtitle")}>
			<View style={styles.body}>
				<Calendar
					value={settings.examDate}
					onChange={(day) => {
						updateSettings({ examDate: day });
						onClose();
					}}
					language={language}
					rtl={isRtl(language)}
				/>
				<Button
					label={t("settings.examDate.clear")}
					variant="secondary"
					onPress={() => {
						updateSettings({ examDate: null });
						onClose();
					}}
				/>
			</View>
		</Sheet>
	);
}

const styles = StyleSheet.create({
	body: { gap: 12, paddingBottom: 8 },
});
