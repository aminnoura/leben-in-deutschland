import React, { useEffect, useState } from "react";
import { Alert, StyleSheet, TextInput, View } from "react-native";
import { Fonts, Radius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { SuggestionTarget } from "@/components/question/Question";
import { SUGGESTION_URL } from "@/constants/config";
import { useT } from "@/i18n";

type SubmitSuggestionProps = {
	target: SuggestionTarget | null;
	onClose: () => void;
};

const SubmitSuggestion = ({ target, onClose }: SubmitSuggestionProps) => {
	const { colors } = useTheme();
	const t = useT();
	const [suggestion, setSuggestion] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	useEffect(() => {
		if (target) setSuggestion("");
	}, [target]);

	const submitSuggestion = async () => {
		if (!target || !SUGGESTION_URL) return;
		setIsSubmitting(true);

		const suggestionData = {
			questionNumber: target.questionNumber,
			answerIndex: target.answerIndex,
			text: target.text,
			suggestion: suggestion,
		};

		try {
			const response = await fetch(SUGGESTION_URL, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify(suggestionData),
			});

			const result = await response.json();

			if (response.ok) {
				Alert.alert(t("suggest.thanks"), result.message);
				setSuggestion("");
			} else {
				Alert.alert(t("suggest.error"), result.error || t("suggest.generic"));
			}
		} catch (error) {
			Alert.alert(t("suggest.error"), t("suggest.failed"));
		} finally {
			onClose();
			setIsSubmitting(false);
		}
	};

	return (
		<Sheet
			visible={!!target}
			onClose={onClose}
			title={t("suggest.title")}
			subtitle={t("suggest.subtitle")}
		>
			<View style={styles.body}>
				<View style={[styles.quote, { backgroundColor: colors.surfaceAlt, borderLeftColor: colors.primary }]}>
					<AppText variant="body">{target?.text}</AppText>
				</View>
				<TextInput
					value={suggestion}
					onChangeText={setSuggestion}
					placeholder={t("suggest.placeholder")}
					placeholderTextColor={colors.textSubtle}
					multiline
					style={[
						styles.input,
						{ backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text },
					]}
				/>
				<Button
					label={isSubmitting ? t("suggest.sending") : t("suggest.send")}
					icon="paper-plane-outline"
					onPress={submitSuggestion}
					disabled={isSubmitting || !suggestion.trim()}
					size="lg"
				/>
			</View>
		</Sheet>
	);
};

const styles = StyleSheet.create({
	body: { gap: 14, paddingBottom: 8 },
	quote: { padding: 14, borderRadius: Radius.md, borderLeftWidth: 3 },
	input: {
		minHeight: 96,
		borderWidth: 1,
		borderRadius: Radius.md,
		padding: 14,
		fontSize: 16,
		fontFamily: Fonts.regular,
		textAlignVertical: "top",
	},
});

export default SubmitSuggestion;
