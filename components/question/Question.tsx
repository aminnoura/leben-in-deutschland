import { useAppContext } from "@/state/appContext";
import { QuestionType, translateType } from "@/constants/Types";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { SUGGESTION_URL } from "@/constants/config";
import { imageMapper } from "@/assets/images/app/imagesMapper";
import { Ionicons } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import React, { useEffect, useState } from "react";
import { Radius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { AnswerOption, AnswerState } from "@/components/ui/AnswerOption";
import { useT } from "@/i18n";
import { useStudy } from "@/state/study";

export type SuggestionTarget = { questionNumber: number; answerIndex: number; text: string };

interface QuestionBoxProps {
	question: QuestionType;
	onSuggest: (target: SuggestionTarget) => void;
}

const isRtl = (t: translateType) => t === translateType.PE || t === translateType.AR;

const QuestionBox = ({ question, onSuggest }: QuestionBoxProps) => {
	const { questionIndex, hideRightAnswer, state, userAnswers, setUserAnswers, translate } = useAppContext();
	const { colors } = useTheme();
	const t = useT();
	const { recordAnswer, isBookmarked, toggleBookmark } = useStudy();
	const [speaking, setSpeaking] = useState(false);
	const chosen = userAnswers[question.id];
	const bookmarked = isBookmarked(question.id);

	// The card is keyed by question, so leaving it ends any reading in progress.
	useEffect(() => () => void Speech.stop(), []);

	const toggleSpeech = () => {
		if (speaking) {
			Speech.stop();
			setSpeaking(false);
			return;
		}
		const letters = ["A", "B", "C", "D"];
		const text = [
			question.question.main,
			...question.answers.map((a, i) => `${letters[i]}: ${a.content.main}`),
		].join(". \n");
		setSpeaking(true);
		Speech.speak(text, {
			language: "de-DE",
			rate: 0.9,
			onDone: () => setSpeaking(false),
			onStopped: () => setSpeaking(false),
			onError: () => setSpeaking(false),
		});
	};
	const answered = chosen !== -1 && chosen !== undefined;
	const tKey = translate.toLowerCase() as keyof QuestionType["question"];
	const showTranslation = translate !== translateType.NO;

	const answerState = (answerIndex: number, rightAnswer: boolean): AnswerState => {
		if (!answered) return "idle";
		if (answerIndex === chosen) return rightAnswer ? "correct" : "wrong";
		if (rightAnswer && !hideRightAnswer) return "correct";
		return "idle";
	};

	let imageData;
	if (question?.image) {
		if (Number(question.image) >= 300) {
			imageData = imageMapper[`${state}${question.image}`];
		} else {
			imageData = imageMapper[question.image];
		}
	}

	const handleUserAnswer = (userAnswerIndex: number) => {
		const newUserAnswers = [...userAnswers];
		newUserAnswers[Number(question?.id)] = userAnswerIndex;
		setUserAnswers(newUserAnswers);
		recordAnswer(question.id, question.answers[userAnswerIndex]?.key === 1);
	};

	const correctChosen = answered && question.answers[chosen]?.key === 1;

	const suggestButton = (answerIndex: number, text: string) =>
		SUGGESTION_URL ? (
			<Pressable
				hitSlop={8}
				accessibilityLabel={t("question.suggest")}
				onPress={() => onSuggest({ questionNumber: questionIndex, answerIndex, text })}
				style={({ pressed }) => [styles.suggest, { opacity: pressed ? 0.5 : 1 }]}
			>
				<Ionicons name="create-outline" size={18} color={colors.textSubtle} />
			</Pressable>
		) : null;

	return (
		<Card style={styles.card}>
			<View style={styles.metaRow}>
				<View style={[styles.idPill, { backgroundColor: colors.primarySoft }]}>
					<AppText variant="caption" tone="primary">
						{t("question.label", { id: question.id })}
					</AppText>
				</View>
				<AppText variant="caption" tone="subtle" numberOfLines={1} style={styles.category}>
					{question.category ?? ""}
				</AppText>
				<Pressable
					onPress={toggleSpeech}
					hitSlop={6}
					accessibilityRole="button"
					accessibilityLabel={speaking ? t("question.stop") : t("question.listen")}
					style={({ pressed }) => [
						styles.iconButton,
						{ backgroundColor: speaking ? colors.primarySoft : colors.surfaceAlt, opacity: pressed ? 0.7 : 1 },
					]}
				>
					<Ionicons
						name={speaking ? "stop" : "volume-medium-outline"}
						size={18}
						color={speaking ? colors.primaryText : colors.textMuted}
					/>
				</Pressable>
				<Pressable
					onPress={() => toggleBookmark(question.id)}
					hitSlop={6}
					accessibilityRole="button"
					accessibilityState={{ selected: bookmarked }}
					accessibilityLabel={bookmarked ? t("question.unsave") : t("question.save")}
					style={({ pressed }) => [
						styles.iconButton,
						{ backgroundColor: bookmarked ? colors.warningSoft : colors.surfaceAlt, opacity: pressed ? 0.7 : 1 },
					]}
				>
					<Ionicons
						name={bookmarked ? "star" : "star-outline"}
						size={18}
						color={bookmarked ? colors.warning : colors.textMuted}
					/>
				</Pressable>
			</View>

			{imageData ? (
				<View style={[styles.imageFrame, { backgroundColor: colors.surfaceAlt }]}>
					<Image source={imageData} style={styles.image} resizeMode="contain" />
				</View>
			) : null}

			<AppText variant="heading">{question.question.main}</AppText>

			{showTranslation && (
				<View style={[styles.translation, { backgroundColor: colors.surfaceAlt }]}>
					<AppText
						variant="body"
						tone="muted"
						style={[styles.translationText, isRtl(translate) && styles.rtl]}
					>
						{question.question[tKey]}
					</AppText>
					{suggestButton(-1, question.question.main)}
				</View>
			)}

			<View style={styles.answers}>
				{question.answers.map((answer, index) => (
					<AnswerOption
						key={index}
						index={index}
						text={answer.content.main}
						translation={showTranslation ? answer.content[tKey] : undefined}
						rtl={isRtl(translate)}
						state={answerState(index, answer.key === 1)}
						onPress={() => handleUserAnswer(index)}
						accessory={showTranslation ? suggestButton(index, answer.content.main) : undefined}
					/>
				))}
			</View>

			{answered && (
				<View
					style={[styles.feedback, { backgroundColor: correctChosen ? colors.successSoft : colors.dangerSoft }]}
				>
					<Ionicons
						name={correctChosen ? "checkmark-circle" : "close-circle"}
						size={20}
						color={correctChosen ? colors.success : colors.danger}
					/>
					<AppText variant="caption" tone={correctChosen ? "success" : "danger"}>
						{correctChosen ? t("question.correct") : t("question.wrong")}
					</AppText>
				</View>
			)}
		</Card>
	);
};

export default QuestionBox;

const styles = StyleSheet.create({
	card: { gap: 16 },
	metaRow: { flexDirection: "row", alignItems: "center", gap: 10 },
	idPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
	iconButton: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
	category: { flex: 1 },
	imageFrame: { borderRadius: Radius.md, padding: 12, alignItems: "center" },
	image: { width: "100%", height: 180 },
	translation: { flexDirection: "row", gap: 10, padding: 14, borderRadius: Radius.md, alignItems: "flex-start" },
	// System font: Inter has no Arabic/Persian glyphs.
	translationText: { flex: 1, fontFamily: undefined, fontSize: 15, lineHeight: 22 },
	rtl: { textAlign: "right", writingDirection: "rtl" },
	answers: { gap: 10 },
	suggest: { padding: 4 },
	feedback: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: Radius.md },
});
