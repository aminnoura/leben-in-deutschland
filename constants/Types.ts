import { Dispatch, SetStateAction } from "react";

export enum translateType {
	"EN" = "EN",
	"PE" = "PE",
	"NO" = "NO",
	"TR" = "TR",
	"AR" = "AR",
	"RU" = "RU",
	"UK" = "UK",
}

export type SubmitSuggestionPropTypes = {
	questionNumber: number;
	answerIndex?: number;
	text: string;
	setSubmitDetails?: Dispatch<SetStateAction<SubmitSuggestionPropTypes & { display: boolean; }>>
};

export type QuestionType = {
	id: number;
	question: {
		main: string;
		en: string;
		pe: string;
		ru: string;
		uk: string;
		ar: string;
		tr: string;
	};
	answers: {
		content: {
			main: string;
			en: string;
			pe: string;
			ru: string;
			uk: string;
			ar: string;
			tr: string;
		};
		key: number;
	}[];
	category: string;
	image?: any;
}
